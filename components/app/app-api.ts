interface ProjectFilters {
  dim?: string;
  status?: string;
  q?: string;
  sort?: string;
}

interface Milestone {
  stage: string;
  date: string;
}

interface ApiProject {
  id: string;
  name: string;
  dim: string;
  fac: string;
  bldg: string;
  lead: string;
  status: string;
  co2e: number;
  base: number;
  cost: number;
  eur: number;
  s: { carbon: number; cost: number; sdg: number; lockin: number; data: number };
  sdgs: number[];
  syn: [string, string][];
  blurb: string;
  milestones: Milestone[];
  link: string;
}

const CATEGORY_MAP: Record<string, string> = {
  energy: 'Energy',
  transport: 'Transport',
  mobility: 'Transport',
  'circular economy': 'Circular Economy',
  waste: 'Circular Economy',
  water: 'Water',
  digital: 'Digital',
  biodiversity: 'Biodiversity',
  wellbeing: 'Wellbeing',
  food: 'Circular Economy',
  climate: 'Energy',
  education: 'Wellbeing',
  buildings: 'Transport'
};

const parseJson = (val: any, fallback: any) => {
  if (!val) return fallback;
  try { return typeof val === 'string' ? JSON.parse(val) : val; } catch { return fallback; }
};

const mapDocumentToProject = (doc: any): ApiProject => {
  const cat = (doc.category || '').toLowerCase();
  const ext = parseJson(doc.aiTags, {});
  return {
    id: doc.$id,
    name: doc.title || '',
    dim: CATEGORY_MAP[cat] || doc.category || 'Energy',
    fac: doc.department || '',
    bldg: doc.building || ext.bldg || '',
    lead: doc.contactName || '',
    status: doc.status || 'ongoing',
    co2e: doc.co2e ?? ext.co2e ?? 0,
    base: doc.base ?? ext.base ?? 0,
    cost: doc.cost ?? ext.cost ?? 0,
    eur: doc.eur ?? ext.eur ?? 0,
    s: doc.scores ? parseJson(doc.scores, ext.s) : (ext.s || { carbon: 50, cost: 50, sdg: 50, lockin: 50, data: 50 }),
    sdgs: doc.sdgs ? parseJson(doc.sdgs, ext.sdgs || []) : (ext.sdgs || []),
    syn: doc.synergies ? parseJson(doc.synergies, ext.syn || []) : (ext.syn || []),
    blurb: doc.description || '',
    milestones: doc.milestones ? parseJson(doc.milestones, ext.milestones || []) : (ext.milestones || []),
    link: doc.link || ''
  };
};

let apiAvailable: boolean | null = null;

export const createAppApi = (appwrite: any, PROJECTS: any[]) => {
  const { listDocuments, getDocument, queryEqual, querySearch, queryLimit, queryOffset, queryOrderDesc } = appwrite;

  const checkApiAvailability = async (): Promise<boolean> => {
    if (apiAvailable !== null) return apiAvailable;

    try {
      const response = await listDocuments([queryLimit(1)]);
      apiAvailable = response.documents.length >= 0;
      return apiAvailable;
    } catch {
      apiAvailable = false;
      return false;
    }
  };

  const fetchProjects = async (
    offset: number,
    limit: number,
    filters: ProjectFilters = {}
  ): Promise<{ projects: ApiProject[]; total: number }> => {
    const isAvailable = await checkApiAvailability();

    if (!isAvailable) {
      let filtered = [...PROJECTS];

      if (filters.dim && filters.dim !== 'All') {
        filtered = filtered.filter((p) => p.dim === filters.dim);
      }
      if (filters.status && filters.status !== 'All') {
        filtered = filtered.filter((p) => p.status === filters.status);
      }
      if (filters.q) {
        const query = filters.q.toLowerCase();
        filtered = filtered.filter((p) =>
          `${p.name}${p.fac}${p.bldg}${p.lead}${p.dim}`.toLowerCase().includes(query)
        );
      }

      if (filters.sort === 'cost') {
        filtered.sort((a, b) => a.eur - b.eur);
      } else if (filters.sort === 'co2e') {
        filtered.sort((a, b) => b.co2e - a.co2e);
      }

      return {
        projects: filtered.slice(offset, offset + limit),
        total: filtered.length
      };
    }

    const queries: any[] = [
      queryOffset(offset),
      queryLimit(limit),
      queryOrderDesc('$createdAt')
    ];

    if (filters.dim && filters.dim !== 'All') {
      queries.push(queryEqual('category', filters.dim));
    }
    if (filters.status && filters.status !== 'All') {
      queries.push(queryEqual('status', filters.status));
    }
    if (filters.q) {
      queries.push(querySearch('title', filters.q));
    }

    try {
      const response = await listDocuments(queries);
      return {
        projects: response.documents.map(mapDocumentToProject),
        total: response.total
      };
    } catch {
      apiAvailable = false;
      return fetchProjects(offset, limit, filters);
    }
  };

  const fetchProjectById = async (id: string): Promise<ApiProject | null> => {
    const localProject = PROJECTS.find((p) => p.id === id);
    if (localProject) return localProject;

    const isAvailable = await checkApiAvailability();
    if (!isAvailable) return null;

    try {
      const doc = await getDocument(id);
      return mapDocumentToProject(doc);
    } catch {
      return null;
    }
  };

  const fetchMeta = async (): Promise<{ dims: string[]; departments: string[] }> => {
    const isAvailable = await checkApiAvailability();
    if (!isAvailable) {
      const dims = [...new Set(PROJECTS.map((p) => p.dim))];
      const departments = [...new Set(PROJECTS.map((p) => p.fac))].sort();
      return { dims, departments };
    }

    try {
      const response = await listDocuments([queryLimit(100)]);
      const docs = response.documents;
      const dims = [...new Set(docs.map((d) => d.category))];
      const departments = [...new Set(docs.map((d) => d.department))].sort();
      return { dims, departments };
    } catch {
      const dims = [...new Set(PROJECTS.map((p) => p.dim))];
      const departments = [...new Set(PROJECTS.map((p) => p.fac))].sort();
      return { dims, departments };
    }
  };

  return { fetchProjects, fetchProjectById, fetchMeta };
};

export type { ApiProject, Milestone, ProjectFilters };
