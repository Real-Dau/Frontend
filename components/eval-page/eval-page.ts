const loadTemplate = async (): Promise<string> => {
  const response = await fetch('./components/eval-page/eval-page.html');

  if (!response.ok) {
    throw new Error('Failed to load eval-page template.');
  }

  return response.text();
};

export const createEvalPageComponent = async () => ({
  emits: ['go', 'apply-overlay'],
  props: {
    currentPage: { required: true, type: String },
    projects: { required: true, type: Array },
    evalHistory: { required: true, type: Array },
    evalOverlays: { required: true, type: Object },
    score: { required: true, type: Function }
  },
  data() {
    return {
      evalText: '',
      evalLoading: false,
      evalError: '',
      evalResult: null as any,
      evalRaw: '',
      showRaw: false,
      showApplyPicker: false,
      selectedProjectId: '',
      statusText: ''
    };
  },
  computed: {
    evalCount(): number {
      return this.evalHistory.length;
    },
    evalAvg(): string {
      if (this.evalHistory.length === 0) return '—';
      const avg = Math.round(
        this.evalHistory.reduce((a: number, h: any) => a + h.result.total, 0) / this.evalHistory.length
      );
      return String(avg);
    },
    overlayCount(): number {
      return Object.keys(this.evalOverlays).length;
    }
  },
  methods: {
    async handleEvaluate() {
      const text = this.evalText.trim();
      if (!text) {
        this.evalError = 'Please enter some text to evaluate.';
        return;
      }
      if (text.length < 20) {
        this.evalError = 'Please enter at least 20 characters for a meaningful evaluation.';
        return;
      }
      this.evalError = '';
      this.evalLoading = true;
      this.statusText = 'Contacting Gemini API…';

      try {
        const gemini = (window as any).__geminiModule;
        if (!gemini) throw new Error('Gemini module not loaded');

        const prompt = gemini.buildEvalPrompt(text);
        const system = 'You are an expert research evaluator at a university sustainability hub. Always return valid JSON only. Never include markdown or explanations.';
        const raw = await gemini.callGemini(prompt, system);
        const parsed = gemini.parseEvalResponse(raw);

        if (!parsed) {
          throw new Error('Could not parse AI response as JSON.');
        }

        const result = gemini.computeEvalResult(parsed);
        this.evalResult = result;
        this.evalRaw = raw;
        this.statusText = `✓ Evaluated · ${result.total}/100`;

        (window as any).__lastEvalResult = { result, raw, text };

        setTimeout(() => {
          if (this.statusText.startsWith('✓')) this.statusText = '';
        }, 6000);
      } catch (e: any) {
        this.evalError = `Evaluation failed: ${e.message}`;
        this.statusText = '✗ Failed';
      } finally {
        this.evalLoading = false;
      }
    },
    clearEval() {
      this.evalText = '';
      this.evalError = '';
      this.statusText = '';
      this.evalResult = null;
      this.evalRaw = '';
      this.showRaw = false;
    },
    toggleRaw() {
      this.showRaw = !this.showRaw;
    },
    saveToHistory() {
      const last = (window as any).__lastEvalResult;
      if (!last) return;
      this.$emit('save-history', {
        text: last.text,
        result: last.result,
        raw: last.raw,
        timestamp: Date.now()
      });
      this.statusText = '💾 Saved to history';
      setTimeout(() => {
        if (this.statusText === '💾 Saved to history') this.statusText = '';
      }, 3000);
    },
    toggleApplyPicker() {
      this.showApplyPicker = !this.showApplyPicker;
      if (this.showApplyPicker && this.projects.length > 0) {
        this.selectedProjectId = (this.projects[0] as any).id;
      }
    },
    applyOverlay() {
      const last = (window as any).__lastEvalResult;
      if (!last || !this.selectedProjectId) return;
      this.$emit('apply-overlay', this.selectedProjectId, last.result);
      this.showApplyPicker = false;
      this.statusText = `📊 Applied AI overlay`;
      setTimeout(() => {
        if (this.statusText.startsWith('📊')) this.statusText = '';
      }, 4000);
    },
    loadHistoryEntry(entry: any) {
      this.evalResult = entry.result;
      this.evalRaw = entry.raw;
      this.evalText = entry.text;
      this.showRaw = false;
    },
    getProjectById(id: string): any {
      return (this.projects as any[]).find((p) => p.id === id) || null;
    },
    getProjectName(id: string): string {
      const p = this.getProjectById(id);
      return p ? p.name : id;
    },
    getProjectScore(id: string): number {
      const p = this.getProjectById(id);
      return p ? this.score(p) : 0;
    },
    getProjectDimColor(id: string): string {
      const p = this.getProjectById(id);
      if (!p) return '#999';
      const dims: Record<string, string> = {
        Energy: '#b26b00',
        Transport: '#2e5e8c',
        Circular: '#3e7a4e',
        Water: '#1e7a8c',
        Digital: '#5b4b8a',
        Bio: '#6e7b2e',
        Wellbeing: '#a24a6b'
      };
      return dims[p.dim] || '#999';
    },
    getProjectStatus(id: string): string {
      const p = this.getProjectById(id);
      return p ? p.status : '';
    },
    handleKeydown(e: KeyboardEvent) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        this.handleEvaluate();
      }
      if (e.key === 'Escape') {
        this.showApplyPicker = false;
      }
    }
  },
  template: await loadTemplate()
});
