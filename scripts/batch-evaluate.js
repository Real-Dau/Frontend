#!/usr/bin/env node
/**
 * Batch Gemini Evaluation + Appwrite Upload
 *
 * Reads enddata.json, evaluates each project with Gemini sustainability criteria,
 * and uploads results to Appwrite.
 *
 * Usage: node scripts/batch-evaluate.js [--dry-run] [--resume]
 *
 * Options:
 *   --dry-run   Evaluate but don't upload to Appwrite
 *   --resume    Skip already-evaluated projects (reads batch-eval-progress.json)
 */

import { config } from 'dotenv';
config({ path: new URL('../.env', import.meta.url) });

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const GEMINI_API_KEY = 'AIzaSyDigf4jhxt0NLxswapb3HAKU_hBSix2D4I';
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const GEMINI_MODEL = 'gemma-4-31b-it';

const APPWRITE_ENDPOINT = process.env.APPWRITE_ENDPOINT;
const APPWRITE_PROJECT_ID = process.env.APPWRITE_PROJECT_ID;
const APPWRITE_DATABASE_ID = process.env.APPWRITE_DATABASE_ID;
const APPWRITE_API_KEY = process.env.APPWRITE_API_KEY;
const APPWRITE_COLLECTION_ID = 'projects';

const WEIGHTS = { carbon: 0.30, cost: 0.25, sdg: 0.15, lockin: 0.15, data: 0.15 };
const LABELS = { carbon: 'Carbon', cost: 'Cost', sdg: 'SDG reach', lockin: 'Lock-in avoidance', data: 'Data quality' };
const RED_KEYS = ['carbon'];

const BATCH_SIZE = 10;
const DELAY_MS = 2000;
const PAUSE_MS = 30000;
const MIN_README_LENGTH = 100;

const PROGRESS_FILE = join(__dirname, 'batch-eval-progress.json');
const RESULTS_FILE = join(__dirname, 'batch-eval-results.json');
const ENDDATA_FILE = join(__dirname, '..', '..', 'i.tuprep', 'enddata.json');

const DRY_RUN = process.argv.includes('--dry-run');
const RESUME = process.argv.includes('--resume');

function loadProgress() {
  if (!RESUME || !existsSync(PROGRESS_FILE)) return {};
  try { return JSON.parse(readFileSync(PROGRESS_FILE, 'utf-8')); } catch { return {}; }
}

function saveProgress(progress) {
  writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2));
}

function loadResults() {
  if (!existsSync(RESULTS_FILE)) return [];
  try { return JSON.parse(readFileSync(RESULTS_FILE, 'utf-8')); } catch { return []; }
}

function saveResults(results) {
  writeFileSync(RESULTS_FILE, JSON.stringify(results, null, 2));
}

function buildEvalPrompt(text) {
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
${text}`;
}

async function callGemini(prompt, retries = 3) {
  const url = `${GEMINI_API_BASE}/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const payload = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.3, maxOutputTokens: 2048 }
  };

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 60000);

      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        throw new Error(`${resp.status} ${resp.statusText}: ${errText.substring(0, 200)}`);
      }

      const data = await resp.json();
      const parts = data.candidates?.[0]?.content?.parts || [];
      return parts.map(p => p.text || '').join('');
    } catch (e) {
      if (attempt < retries && [429, 500, 502, 503, 504].includes(Number(e.message?.split(' ')[0]))) {
        console.log(`    Retry ${attempt}/${retries} after error: ${e.message}`);
        await sleep(2000 * attempt);
        continue;
      }
      throw e;
    }
  }
}

function parseEvalResponse(fullResponse) {
  if (!fullResponse || typeof fullResponse !== 'string') return null;
  const text = fullResponse.trim();
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace < firstBrace) return null;

  let potentialJson = text.slice(firstBrace, lastBrace + 1);
  try { return JSON.parse(potentialJson); } catch { /* continue */ }

  // Brace-matching fallback
  let openBraces = 0;
  let endIndex = -1;
  for (let i = firstBrace; i < fullResponse.length; i++) {
    if (fullResponse[i] === '{') openBraces++;
    if (fullResponse[i] === '}') {
      openBraces--;
      if (openBraces === 0) { endIndex = i; break; }
    }
  }
  if (endIndex !== -1) {
    try { return JSON.parse(fullResponse.slice(firstBrace, endIndex + 1)); } catch { /* continue */ }
  }
  return null;
}

function computeEvalResult(parsed) {
  if (!parsed) return null;
  const rawCriteria = parsed.criteria || {};
  const normalized = {};
  for (const [key, val] of Object.entries(rawCriteria)) {
    normalized[key.toLowerCase().replace(/[\s-]/g, '')] = val;
  }

  const scores = Object.keys(WEIGHTS).map(k => {
    let raw = rawCriteria[k] || normalized[k];
    if (!raw) {
      const match = Object.keys(normalized).find(nk => nk.startsWith(k));
      if (match) raw = normalized[match];
    }
    raw = raw || {};
    const scoreVal = typeof raw === 'object'
      ? Math.max(0, Math.min(100, Number(raw.score) || 50))
      : Math.max(0, Math.min(100, Number(raw) || 50));
    const rationale = typeof raw === 'object' ? (raw.rationale || raw.reason || '') : '';
    const contrib = scoreVal * WEIGHTS[k];
    return { k, name: LABELS[k], score: scoreVal, weight: WEIGHTS[k], contrib, rationale, red: RED_KEYS.includes(k) };
  });

  const total = Math.round(scores.reduce((a, s) => a + s.contrib, 0));
  const summary = parsed.summary || '';
  const band = total >= 80 ? 'High impact' : total >= 65 ? 'Strong' : total >= 50 ? 'Moderate' : 'Emerging';
  return { scores, total, summary, band };
}

function extractDescription(readme) {
  if (!readme) return '';
  const lines = readme.split('\n').filter(l => l.trim());
  const desc = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('#')) continue;
    if (trimmed.startsWith('```')) break;
    if (trimmed.startsWith('![') || trimmed.startsWith('[![')) continue;
    if (trimmed.startsWith('|') && trimmed.includes('|')) continue;
    if (trimmed.startsWith('---') || trimmed.startsWith('===') || trimmed.startsWith('***')) break;
    desc.push(trimmed);
    if (desc.join(' ').length > 200) break;
  }
  return desc.join(' ').substring(0, 300) || readme.substring(0, 300);
}

async function uploadToAppwrite(doc) {
  const url = `${APPWRITE_ENDPOINT}/databases/${APPWRITE_DATABASE_ID}/collections/${APPWRITE_COLLECTION_ID}/documents`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Appwrite-Key': APPWRITE_API_KEY,
      'X-Appwrite-Project': APPWRITE_PROJECT_ID
    },
    body: JSON.stringify({
      documentId: doc.documentId,
      data: doc
    })
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Appwrite ${response.status}: ${errText.substring(0, 300)}`);
  }
  return response.json();
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function formatBand(total) {
  return total >= 80 ? 'High impact' : total >= 65 ? 'Strong' : total >= 50 ? 'Moderate' : 'Emerging';
}

async function main() {
  console.log('=== Batch Gemini Evaluation + Appwrite Upload ===');
  console.log(`Dry run: ${DRY_RUN} | Resume: ${RESUME}`);
  console.log();

  const enddata = JSON.parse(readFileSync(ENDDATA_FILE, 'utf-8'));
  const candidates = enddata.projects.filter(p =>
    p.readme_data?.readme && p.readme_data.readme.length >= MIN_README_LENGTH
  );
  console.log(`Total projects in enddata: ${enddata.total_projects}`);
  console.log(`Candidates with README >${MIN_README_LENGTH} chars: ${candidates.length}`);

  const progress = loadProgress();
  const results = loadResults();
  const skipped = candidates.filter(p => progress[String(p.id)]);
  console.log(`Already evaluated (resume): ${skipped.length}`);
  console.log(`To evaluate: ${candidates.length - skipped.length}`);
  console.log();

  let evaluated = 0;
  let failed = 0;
  let uploaded = 0;

  for (let i = 0; i < candidates.length; i++) {
    const project = candidates[i];
    const id = String(project.id);

    if (progress[id]) continue;

    const readmeText = project.readme_data.readme;
    const prompt = buildEvalPrompt(readmeText.substring(0, 8000));

    process.stdout.write(`[${i + 1}/${candidates.length}] ${id} ${project.name.substring(0, 40)}...`);

    try {
      const rawResponse = await callGemini(prompt);
      const parsed = parseEvalResponse(rawResponse);
      const evalResult = computeEvalResult(parsed);

      if (!evalResult) {
        console.log(` PARSE FAILED`);
        failed++;
        progress[id] = { status: 'parse_failed' };
        saveProgress(progress);
        continue;
      }

      console.log(` → ${evalResult.total}/100 (${evalResult.band})`);
      evaluated++;

      const description = extractDescription(readmeText);
      const lastUpdated = project.last_updated || '';

      const appwriteDoc = {
        documentId: id,
        title: project.name,
        description,
        category: 'digital',
        department: 'TU Berlin',
        status: 'current',
        contactName: '',
        contactEmail: '',
        startDate: lastUpdated,
        imageUrl: null,
        link: project.url,
        aiSummary: evalResult.summary,
        aiScore: evalResult.total,
        building: '',
        co2e: 0,
        base: 0,
        cost: 0,
        eur: 0,
        aiTags: JSON.stringify({
          scores: evalResult.scores,
          band: evalResult.band,
          lastUpdated,
          readmeLength: readmeText.length,
          gitlabId: project.id
        }),
        milestones: JSON.stringify([{
          stage: 'Last activity',
          date: lastUpdated
        }])
      };

      const resultEntry = { ...appwriteDoc, evalResult };
      results.push(resultEntry);
      progress[id] = { status: 'evaluated', total: evalResult.total, band: evalResult.band };

      if (!DRY_RUN) {
        try {
          await uploadToAppwrite(appwriteDoc);
          uploaded++;
          progress[id].status = 'uploaded';
        } catch (e) {
          console.log(`    Upload failed: ${e.message}`);
          progress[id].status = 'upload_failed';
          progress[id].error = e.message;
        }
      }

      saveProgress(progress);
      if (results.length % 10 === 0) saveResults(results);

    } catch (e) {
      console.log(` ERROR: ${e.message}`);
      failed++;
      progress[id] = { status: 'error', error: e.message };
      saveProgress(progress);
    }

    if ((i + 1) % BATCH_SIZE === 0 && i + 1 < candidates.length) {
      console.log(`  --- Pausing ${PAUSE_MS / 1000}s (batch ${Math.floor(i / BATCH_SIZE) + 1}) ---`);
      await sleep(PAUSE_MS);
    } else {
      await sleep(DELAY_MS);
    }
  }

  saveResults(results);

  console.log();
  console.log('=== Summary ===');
  console.log(`Evaluated: ${evaluated}`);
  console.log(`Failed: ${failed}`);
  console.log(`Uploaded: ${uploaded}`);
  console.log(`Results saved to: ${RESULTS_FILE}`);

  if (results.length > 0) {
    const bands = { 'High impact': 0, 'Strong': 0, 'Moderate': 0, 'Emerging': 0 };
    results.forEach(r => { if (r.evalResult) bands[r.evalResult.band]++; });
    console.log();
    console.log('Score distribution:');
    Object.entries(bands).forEach(([band, count]) => console.log(`  ${band}: ${count}`));
  }
}

main().catch(e => {
  console.error('Fatal error:', e);
  process.exit(1);
});
