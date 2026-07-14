type ModuleLoader = (path: string) => Promise<Record<string, any>>;

const loadTemplate = async (): Promise<string> => {
  const response = await fetch('./components/app/app.html');

  if (!response.ok) {
    throw new Error('Failed to load app template.');
  }

  return response.text();
};

const loadModule = (window as any).loadTypeScriptModule as ModuleLoader;

export const createAppConfig = async () => {
  const [
    appData,
    appUtils,
    appAppwrite,
    siteNavModule,
    landingPageModule,
    dashboardPageModule,
    detailPageModule,
    evalPageModule,
    geminiModule
  ] = await Promise.all([
    loadModule('./components/app/app-data.ts'),
    loadModule('./components/app/app-utils.ts'),
    loadModule('./components/app/app-appwrite.ts'),
    loadModule('./components/site-nav/site-nav.ts'),
    loadModule('./components/landing-page/landing-page.ts'),
    loadModule('./components/dashboard-page/dashboard-page.ts'),
    loadModule('./components/detail-page/detail-page.ts'),
    loadModule('./components/eval-page/eval-page.ts'),
    loadModule('./components/app/app-gemini.ts')
  ]);

  const appApiModule = await loadModule('./components/app/app-api.ts');
  const appApi = appApiModule.createAppApi(appAppwrite, appData.PROJECTS);

  (window as any).__geminiModule = geminiModule;

  const dimensions = appData.DIMENSIONS;
  const weights = appData.WEIGHTS;
  const scoreProject = (project: any) => appUtils.score(project, weights);

  return {
    components: {
      DashboardPage: await dashboardPageModule.createDashboardPageComponent(),
      DetailPage: await detailPageModule.createDetailPageComponent(),
      EvalPage: await evalPageModule.createEvalPageComponent(),
      LandingPage: await landingPageModule.createLandingPageComponent(),
      SiteNav: await siteNavModule.createSiteNavComponent()
    },
    computed: {
      dashboardCountText() {
        return `${this.filteredProjects.length} of ${this.projects.length} projects · ${this.state.dim === 'All' ? 'all dimensions' : this.state.dim}${this.state.status !== 'All' ? ` · ${this.state.status}` : ''}`;
      },
      dashboardSummary() {
        return appUtils.createDashboardSummary(this.projects, weights);
      },
      detailModel() {
        if (!this.selectedProject) {
          return null;
        }

        return appUtils.createDetailModel(
          this.selectedProject,
          this.projects,
          dimensions,
          weights,
          appData.SDG,
          appData.MS_STAGES,
          appData.MS_DONE
        );
      },
      dimensionChips() {
        return [
          { color: '', name: 'All' },
          ...Object.keys(dimensions).map((name) => ({ color: dimensions[name].hex, name }))
        ];
      },
      dimensionSummaries() {
        return appUtils.createDimensionSummaries(this.projects, dimensions);
      },
      filteredProjects() {
        return appUtils.createFilteredProjects(this.projects, this.state, weights);
      },
      heroStats() {
        return appUtils.createHeroStats(this.projects);
      },
      selectedProject() {
        return this.projects.find((project: any) => project.id === this.selectedProjectId) || null;
      },
      weightSegments() {
        const colors = ['var(--tu-red)', '#b81a2a', '#c94b57', '#d67882', '#e2a5ac'];

        return weights.map((weight: any, index: number) => ({
          ...weight,
          color: colors[index],
          label: weight.name === 'SDG reach'
            ? 'SDG'
            : weight.name === 'Lock-in avoidance'
              ? 'Lock-in'
              : weight.name
        }));
      },
      weightDetails() {
        return [
          { description: 'Measured tCO₂e reduction against a documented baseline, using a fixed emission-factor library.', name: 'Carbon', w: 30 },
          { description: 'Cost per tonne abated (€/tCO₂e) — how far each euro of funding actually goes.', name: 'Cost', w: 25 },
          { description: 'Breadth and depth of alignment across the UN\'s 17 Sustainable Development Goals.', name: 'SDG reach', w: 15 },
          { description: 'Does it prevent future high-carbon commitments, or quietly reinforce them?', name: 'Lock-in avoidance', w: 15 },
          { description: 'How solid is the evidence — metered readings and audits, or estimates?', name: 'Data quality', w: 15 }
        ];
      }
    },
    data: () => ({
      currentPage: 'landing',
      dimensions,
      evalHistory: geminiModule.loadEvalHistory(),
      evalOverlays: geminiModule.loadEvalOverlays(),
      isDark: localStorage.getItem('theme') === 'dark' || (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches),
      loading: false,
      allLoaded: false,
      projects: appData.PROJECTS,
      projectsOffset: 0,
      sdg: appData.SDG,
      selectedProjectId: appData.PROJECTS[0]?.id ?? null,
      state: {
        dim: 'All',
        q: '',
        sort: 'score',
        status: 'All'
      }
    }),
    methods: {
      go(page: string) {
        this.currentPage = page;
        window.scrollTo(0, 0);
        const announcer = document.getElementById('page-announcer');
        if (announcer) {
          const pageLabels: Record<string, string> = {
            landing: 'Overview page',
            dashboard: 'Project dashboard',
            detail: 'Project detail',
            eval: 'AI Research Evaluator'
          };
          announcer.textContent = pageLabels[page] || page;
        }
      },
      async loadMore() {
        if (this.loading || this.allLoaded) return;

        this.loading = true;
        try {
          const PAGE_SIZE = 9;
          const result = await appApi.fetchProjects(
            this.projectsOffset,
            PAGE_SIZE,
            {
              dim: this.state.dim,
              status: this.state.status,
              q: this.state.q,
              sort: this.state.sort
            }
          );

          if (result.projects.length < PAGE_SIZE) {
            this.allLoaded = true;
          }

          if (result.projects.length > 0) {
            const existingIds = new Set(this.projects.map((p: any) => p.id));
            const newProjects = result.projects.filter((p: any) => !existingIds.has(p.id));
            this.projects = [...this.projects, ...newProjects];
            this.projectsOffset += result.projects.length;
          }
        } catch {
          this.allLoaded = true;
        } finally {
          this.loading = false;
        }
      },
      openDetail(id: string) {
        this.selectedProjectId = id;
        this.currentPage = 'detail';
        window.scrollTo(0, 0);
        const announcer = document.getElementById('page-announcer');
        if (announcer) {
          const project = this.projects.find((p: any) => p.id === id);
          announcer.textContent = project ? `Project detail: ${project.name}` : 'Project detail';
        }
      },
      scoreProject,
      scrollToSection(id: string) {
        this.currentPage = 'landing';
        this.$nextTick(() => {
          const target = document.getElementById(id);

          if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
          }
        });
      },
      selectDimension(dimension: string) {
        this.state.dim = dimension;
        this.currentPage = 'dashboard';
        this.resetPagination();
        window.scrollTo(0, 0);
      },
      toggleTheme() {
        this.isDark = !this.isDark;
        document.documentElement.classList.toggle('dark', this.isDark);
        localStorage.setItem('theme', this.isDark ? 'dark' : 'light');
      },
      updateDim(dimension: string) {
        this.state.dim = dimension;
        this.resetPagination();
      },
      updateQuery(query: string) {
        this.state.q = query;
        this.resetPagination();
      },
      updateSort(sort: string) {
        this.state.sort = sort;
        this.resetPagination();
      },
      updateStatus(status: string) {
        this.state.status = status;
        this.resetPagination();
      },
      resetPagination() {
        this.projectsOffset = 0;
        this.allLoaded = false;
      },
      saveEvalHistoryEntry(entry: any) {
        this.evalHistory = [...this.evalHistory, entry];
        geminiModule.saveEvalHistory(this.evalHistory);
      },
      applyEvalOverlay(projectId: string, result: any) {
        this.evalOverlays = { ...this.evalOverlays, [projectId]: result };
        geminiModule.saveEvalOverlays(this.evalOverlays);
      }
    },
    template: await loadTemplate(),
    async mounted() {
      document.documentElement.classList.toggle('dark', this.isDark);

      document.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          if (this.currentPage === 'detail') {
            this.go('dashboard');
          }
        }
      });

      try {
        const PAGE_SIZE = 9;
        const result = await appApi.fetchProjects(0, PAGE_SIZE, {});
        if (result.projects.length > 0) {
          this.projects = result.projects;
          this.projectsOffset = result.projects.length;
          if (this.projects.length > 0) {
            this.selectedProjectId = this.projects[0].id;
          }
          if (result.projects.length < PAGE_SIZE) {
            this.allLoaded = true;
          }
        }
      } catch {
        // Fallback to local data (already loaded)
      }
    },
    watch: {
      currentPage() {
        this.$nextTick(() => {
          const heading = document.querySelector('h1') as HTMLElement;
          if (heading) {
            heading.setAttribute('tabindex', '-1');
            heading.focus();
          }
        });
      }
    }
  };
};
