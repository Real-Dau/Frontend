const loadTemplate = async (): Promise<string> => {
  const response = await fetch('./components/dashboard-page/dashboard-page.html');

  if (!response.ok) {
    throw new Error('Failed to load dashboard-page template.');
  }

  return response.text();
};

export const createDashboardPageComponent = async () => ({
  emits: ['open-detail', 'update-dim', 'update-query', 'update-sort', 'update-status', 'load-more'],
  methods: {
    fmt(value: number) {
      return Number(value).toLocaleString('en-US');
    },
    setupIntersectionObserver() {
      const sentinel = this.$refs.sentinel as HTMLElement;
      if (!sentinel) return;

      this._observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting && !this.loading && !this.allLoaded) {
            this.$emit('load-more');
          }
        },
        { rootMargin: '200px' }
      );

      this._observer.observe(sentinel);
    }
  },
  props: {
    currentPage: { required: true, type: String },
    dashboardCountText: { required: true, type: String },
    dashboardSummary: { required: true, type: Array },
    dimensionChips: { required: true, type: Array },
    dimensions: { required: true, type: Object },
    evalOverlays: { default: () => ({}), type: Object },
    filteredProjects: { required: true, type: Array },
    loading: { default: false, type: Boolean },
    allLoaded: { default: false, type: Boolean },
    score: { required: true, type: Function },
    sdg: { required: true, type: Object },
    state: { required: true, type: Object }
  },
  setup() {
    return {
      statuses: [
        { label: 'All statuses', value: 'All' },
        { label: 'Concept', value: 'concept' },
        { label: 'Ongoing', value: 'ongoing' },
        { label: 'Finalized', value: 'finalized' }
      ],
      _observer: null as IntersectionObserver | null
    };
  },
  mounted() {
    this.setupIntersectionObserver();
  },
  beforeUnmount() {
    if (this._observer) {
      this._observer.disconnect();
    }
  },
  template: await loadTemplate()
});
