const APPWRITE_ENDPOINT = 'https://fra.cloud.appwrite.io/v1';
const APPWRITE_PROJECT_ID = '6a4668ad000086797b18';
const APPWRITE_DATABASE_ID = '6a4668f1001f888cbcf3';
const APPWRITE_COLLECTION_ID = 'projects';

interface AppwriteQuery {
  method: string;
  attribute: string;
  values: (string | number)[];
}

const buildQueryString = (queries: AppwriteQuery[]): string => {
  return queries
    .map((q) => {
      const obj: Record<string, unknown> = { method: q.method };
      if (q.attribute) obj.attribute = q.attribute;
      if (q.values && q.values.length > 0) obj.values = q.values;
      return `queries[]=${encodeURIComponent(JSON.stringify(obj))}`;
    })
    .join('&');
};

export const queryEqual = (attribute: string, value: string): AppwriteQuery => ({
  method: 'equal',
  attribute,
  values: [value]
});

export const querySearch = (attribute: string, value: string): AppwriteQuery => ({
  method: 'search',
  attribute,
  values: [value]
});

export const queryLimit = (limit: number): AppwriteQuery => ({
  method: 'limit',
  attribute: '',
  values: [limit]
});

export const queryOffset = (offset: number): AppwriteQuery => ({
  method: 'offset',
  attribute: '',
  values: [offset]
});

export const queryOrderDesc = (attribute: string): AppwriteQuery => ({
  method: 'orderDesc',
  attribute,
  values: []
});

interface AppwriteDocument {
  $id: string;
  $createdAt: string;
  $updatedAt: string;
  title: string;
  description: string;
  category: string;
  department: string;
  status: string;
  contactName: string;
  contactEmail: string;
  startDate: string;
  imageUrl?: string;
  link?: string;
  aiSummary?: string;
  aiScore?: number;
  aiTags?: string;
}

interface ListDocumentsResponse {
  documents: AppwriteDocument[];
  total: number;
}

export const listDocuments = async (
  queries: AppwriteQuery[] = []
): Promise<ListDocumentsResponse> => {
  const queryString = buildQueryString(queries);
  const url = `${APPWRITE_ENDPOINT}/databases/${APPWRITE_DATABASE_ID}/collections/${APPWRITE_COLLECTION_ID}/documents?${queryString}`;

  const response = await fetch(url, {
    headers: {
      'X-Appwrite-Project': APPWRITE_PROJECT_ID
    }
  });

  if (!response.ok) {
    throw new Error(`Appwrite API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
};

export const getDocument = async (documentId: string): Promise<AppwriteDocument> => {
  const url = `${APPWRITE_ENDPOINT}/databases/${APPWRITE_DATABASE_ID}/collections/${APPWRITE_COLLECTION_ID}/documents/${documentId}`;

  const response = await fetch(url, {
    headers: {
      'X-Appwrite-Project': APPWRITE_PROJECT_ID
    }
  });

  if (!response.ok) {
    throw new Error(`Appwrite API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
};

export type {
  AppwriteDocument,
  AppwriteQuery,
  ListDocumentsResponse
};
