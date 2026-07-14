const GEMINI_API_KEY = 'AIzaSyDigf4jhxt0NLxswapb3HAKU_hBSix2D4I';
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const GEMINI_MODEL = 'gemma-4-31b-it';

interface EvalCriteria {
  score: number;
  rationale: string;
}

interface EvalParsed {
  criteria: Record<string, EvalCriteria>;
  summary: string;
}

interface EvalScore {
  k: string;
  name: string;
  score: number;
  weight: number;
  contrib: number;
  rationale: string;
  red: boolean;
}

export interface EvalResult {
  scores: EvalScore[];
  total: number;
  summary: string;
  band: string;
}

const WEIGHTS: Record<string, number> = {
  carbon: 0.30,
  cost: 0.25,
  sdg: 0.15,
  lockin: 0.15,
  data: 0.15
};

const LABELS: Record<string, string> = {
  carbon: 'Carbon',
  cost: 'Cost',
  sdg: 'SDG reach',
  lockin: 'Lock-in avoidance',
  data: 'Data quality'
};

const RED_KEYS = ['carbon'];

export const buildEvalPrompt = (text: string, taskContext: string = ''): string => {
  const ctx = taskContext ? `\nContext / original task:\n${taskContext}\n` : '';
  return `Du bist ein präziser JSON-Generator.
Deine Aufgabe ist es, einen Projektvorschlag anhand definierter Kriterien zu bewerten.

AUSGABE-FORMAT:
Antworte AUSSCHLIESSLICH mit einem einzigen, validen JSON-Objekt.
Generiere KEINE Einleitung, KEINE Erklärungen, KEIN Markdown (benutze KEINE \`\`\` oder \`\`\`json Block-Formatierungen) und KEINEN Text nach dem JSON.

Die JSON-Struktur MUSS exakt so aussehen:
{
  "criteria": {
    "Carbon": { "score": <Zahl>, "rationale": "<Ein Satz>" },
    "Cost": { "score": <Zahl>, "rationale": "<Ein Satz>" },
    "SDG reach": { "score": <Zahl>, "rationale": "<Ein Satz>" },
    "Lock-in avoidance": { "score": <Zahl>, "rationale": "<Ein Satz>" },
    "Data quality": { "score": <Zahl>, "rationale": "<Ein Satz>" }
  },
  "summary": "<Ein Satz>"
}

Bewertungsregeln:
- Carbon (30%): CO₂e-Reduktion, klimarelevante Wirkung. 0=sehr schwach, 100=exzellent.
- Cost (25%): Kosteneffizienz pro Tonne CO₂e. 0=sehr teuer/ineffizient, 100=sehr kosteneffizient.
- SDG reach (15%): Beitrag zu UN Sustainable Development Goals. 0=kein Bezug, 100=starke oder viele SDG-Bezüge.
- Lock-in avoidance (15%): Vermeidung von zukünftigen High-Carbon-Commitments. 0=keine Vermeidung, 100=aktiv vermeidend.
- Data quality (15%): Qualität der Datengrundlage / Messung. 0=Schätzungen, 100=gemessene/auditierte Daten.

Projektvorschlag:
${text}
${ctx}`;
};

export const callGemini = async (prompt: string, system: string = ''): Promise<string> => {
  const url = `${GEMINI_API_BASE}/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const payload: any = { contents: [{ role: 'user', parts: [{ text: prompt }] }] };
  if (system) payload.systemInstruction = { parts: [{ text: system }] };
  payload.generationConfig = { temperature: 0.3, maxOutputTokens: 2048 };

  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(60000)
      });
      if (!resp.ok) throw new Error(`${resp.status} ${resp.statusText}`);
      const data = await resp.json();
      const parts = data.candidates?.[0]?.content?.parts || [];
      return parts.map((p: any) => p.text || '').join('');
    } catch (e: any) {
      lastError = e;
      if (attempt < 3 && [429, 500, 502, 503, 504].includes(Number(e.message?.split(' ')[0]))) {
        await new Promise((r) => setTimeout(r, 2000 * attempt));
        continue;
      }
      throw e;
    }
  }
  throw lastError || new Error('Gemini request failed');
};

export const parseEvalResponse = (fullResponse: string): EvalParsed | null => {
  if (!fullResponse || typeof fullResponse !== 'string') return null;
  const text = fullResponse.trim();

  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');

  if (firstBrace === -1 || lastBrace === -1 || lastBrace < firstBrace) {
    return null;
  }

  let potentialJson = text.slice(firstBrace, lastBrace + 1);

  try {
    return JSON.parse(potentialJson);
  } catch {
    let openBraces = 0;
    let endIndex = -1;

    for (let i = firstBrace; i < fullResponse.length; i++) {
      if (fullResponse[i] === '{') openBraces++;
      if (fullResponse[i] === '}') {
        openBraces--;
        if (openBraces === 0) {
          endIndex = i;
          break;
        }
      }
    }

    if (endIndex !== -1) {
      try {
        return JSON.parse(fullResponse.slice(firstBrace, endIndex + 1));
      } catch {
        // continue to regex fallback
      }
    }

    try {
      const result: EvalParsed = { criteria: {}, summary: '' };
      const scorePatterns = [
        { key: 'carbon', patterns: [/carbon[:\s]*(\d+)/i, /"carbon"[:\s]*(\d+)/i] },
        { key: 'cost', patterns: [/cost[:\s]*(\d+)/i, /"cost"[:\s]*(\d+)/i] },
        { key: 'sdg', patterns: [/sdg[:\s]*(\d+)/i, /"sdg"[:\s]*(\d+)/i, /"SDG reach"[:\s]*(\d+)/i] },
        { key: 'lockin', patterns: [/lock.in[:\s]*(\d+)/i, /"lockin"[:\s]*(\d+)/i, /"Lock-in avoidance"[:\s]*(\d+)/i] },
        { key: 'data', patterns: [/data[:\s]*(\d+)/i, /"data"[:\s]*(\d+)/i, /"Data quality"[:\s]*(\d+)/i] }
      ];
      for (const { key, patterns } of scorePatterns) {
        for (const pat of patterns) {
          const m = potentialJson.match(pat);
          if (m) {
            result.criteria[key] = { score: parseInt(m[1]), rationale: '' };
            break;
          }
        }
      }
      const sumMatch = potentialJson.match(/summary[:\s]*["']([^"']+)["']/i);
      if (sumMatch) result.summary = sumMatch[1];
      if (Object.keys(result.criteria).length >= 3) return result;
    } catch {
      // ignore
    }
    return null;
  }
};

export const computeEvalResult = (parsed: EvalParsed): EvalResult => {
  const rawCriteria = parsed.criteria || {};
  const normalized: Record<string, any> = {};
  for (const [key, val] of Object.entries(rawCriteria)) {
    normalized[key.toLowerCase().replace(/[\s-]/g, '')] = val;
  }

  const scores = Object.keys(WEIGHTS).map((k) => {
    let raw = rawCriteria[k] || normalized[k];
    if (!raw) {
      const match = Object.keys(normalized).find((nk) => nk.startsWith(k));
      if (match) raw = normalized[match];
    }
    raw = raw || {};
    const scoreVal = typeof raw === 'object'
      ? Math.max(0, Math.min(100, Number(raw.score) || 50))
      : Math.max(0, Math.min(100, Number(raw) || 50));
    const rationale = typeof raw === 'object' ? (raw.rationale || raw.reason || '') : '';
    const contrib = scoreVal * WEIGHTS[k];
    return {
      k,
      name: LABELS[k],
      score: scoreVal,
      weight: WEIGHTS[k],
      contrib,
      rationale,
      red: RED_KEYS.includes(k)
    };
  });

  const total = Math.round(scores.reduce((a, s) => a + s.contrib, 0));
  const summary = parsed.summary || '';
  const band = total >= 80 ? 'High impact' : total >= 65 ? 'Strong' : total >= 50 ? 'Moderate' : 'Emerging';

  return { scores, total, summary, band };
};

export const EVAL_HISTORY_KEY = 'sustainall-eval-history';
export const EVAL_OVERLAYS_KEY = 'sustainall-eval-overlays';

export interface EvalHistoryEntry {
  text: string;
  result: EvalResult;
  raw: string;
  timestamp: number;
}

export const loadEvalHistory = (): EvalHistoryEntry[] => {
  try {
    const data = localStorage.getItem(EVAL_HISTORY_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveEvalHistory = (history: EvalHistoryEntry[]): void => {
  localStorage.setItem(EVAL_HISTORY_KEY, JSON.stringify(history));
};

export const loadEvalOverlays = (): Record<string, EvalResult> => {
  try {
    const data = localStorage.getItem(EVAL_OVERLAYS_KEY);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
};

export const saveEvalOverlays = (overlays: Record<string, EvalResult>): void => {
  localStorage.setItem(EVAL_OVERLAYS_KEY, JSON.stringify(overlays));
};
