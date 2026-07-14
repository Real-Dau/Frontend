/**
 * Appwrite Data Seeding Script
 *
 * Packs all extended project data (co2e, base, cost, scores, sdgs, syn, milestones)
 * into the existing 'aiTags' JSON string field due to Appwrite free-tier attribute limits.
 *
 * Usage: node scripts/seed-projects.js
 */

import { config } from 'dotenv';
config({ path: '.env' });

import { Client, Databases, Permission, Role } from 'node-appwrite';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const endpoint = process.env.APPWRITE_ENDPOINT;
const projectId = process.env.APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;
const databaseId = process.env.APPWRITE_DATABASE_ID;
const collectionId = 'projects';

if (!endpoint || !projectId || !apiKey || !databaseId) {
  console.error('Missing required environment variables. Check your .env file.');
  process.exit(1);
}

const client = new Client()
  .setEndpoint(endpoint)
  .setProject(projectId)
  .setKey(apiKey);

const databases = new Databases(client);

const CATEGORY_MAP = {
  Energy: 'energy',
  Transport: 'mobility',
  'Circular Economy': 'waste',
  Water: 'water',
  Digital: 'climate',
  Biodiversity: 'biodiversity',
  Wellbeing: 'education'
};

const STATUS_MAP = {
  ongoing: 'ongoing',
  finalized: 'completed',
  concept: 'planned'
};

async function main() {
  const rawPath = join(__dirname, '..', 'components', 'app', 'app-data.ts');
  const raw = readFileSync(rawPath, 'utf-8');

  const projectsMatch = raw.match(/export const PROJECTS = (\[[\s\S]*?\]);/);
  if (!projectsMatch) {
    console.error('Could not parse PROJECTS from app-data.ts');
    process.exit(1);
  }

  const projectsJson = projectsMatch[1]
    .replace(/(\w+):/g, '"$1":')
    .replace(/'([^']*)'/g, '"$1"');

  let projects;
  try {
    projects = JSON.parse(projectsJson);
  } catch {
    console.error('Could not parse PROJECTS JSON.');
    process.exit(1);
  }

  console.log(`Seeding ${projects.length} projects...`);

  for (const project of projects) {
    const category = CATEGORY_MAP[project.dim] || 'energy';
    const status = STATUS_MAP[project.status] || 'ongoing';

    const extData = {
      co2e: project.co2e,
      base: project.base,
      cost: project.cost,
      eur: project.eur,
      bldg: project.bldg,
      s: project.s,
      sdgs: project.sdgs,
      syn: project.syn,
      milestones: project.milestones || []
    };

    const updatePayload = {
      building: project.bldg || '',
      co2e: project.co2e,
      base: project.base,
      cost: project.cost,
      eur: project.eur,
      aiTags: JSON.stringify(extData)
    };

    try {
      await databases.updateDocument(
        databaseId,
        collectionId,
        project.id,
        updatePayload
      );
      console.log(`  ✓ ${project.name}`);
    } catch (e) {
      const msg = e?.message || String(e);
      if (msg.includes('document_not_found')) {
        try {
          await databases.createDocument(
            databaseId,
            collectionId,
            project.id,
            {
              title: project.name,
              description: project.blurb,
              category,
              department: project.fac,
              status,
              contactName: project.lead,
              contactEmail: 'contact@tu-berlin.de',
              startDate: new Date().toISOString(),
              imageUrl: null,
              aiSummary: '',
              aiScore: null,
              ...updatePayload
            },
            [Permission.read(Role.any()), Permission.write(Role.any())]
          );
          console.log(`  ✓ ${project.name} (created)`);
        } catch (e2) {
          console.error(`  ✗ ${project.name}: ${e2?.message || e2}`);
        }
      } else {
        console.error(`  ✗ ${project.name}: ${msg}`);
      }
    }
  }

  console.log('Seeding complete!');
}

main().catch((e) => {
  console.error('Seeding failed:', e);
  process.exit(1);
});
