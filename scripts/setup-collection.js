/**
 * Appwrite Collection Setup Script
 *
 * Run this script to create the 'projects' collection in your Appwrite database.
 * Requires: npm install node-appwrite dotenv
 *
 * Usage: node scripts/setup-collection.js
 *
 * Environment variables (set in .env):
 *   APPWRITE_ENDPOINT=https://fra.cloud.appwrite.io/v1
 *   APPWRITE_PROJECT_ID=6a4668ad000086797b18
 *   APPWRITE_API_KEY=your_api_key_here
 *   APPWRITE_DATABASE_ID=6a4668f1001f888cbcf3
 */

import { config } from 'dotenv';
config({ path: '.env' });

import { Client, Databases, DatabasesIndexType, Permission, Role } from 'node-appwrite';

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

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  console.log('Creating collection "projects"...');

  try {
    await databases.createCollection(
      databaseId,
      collectionId,
      'projects',
      [Permission.read(Role.any()), Permission.write(Role.any())],
      false,
      true
    );
    console.log('Collection created!');
  } catch (e) {
    const msg = e?.message || String(e);
    if (msg.includes('already exists')) {
      console.log('Collection already exists, skipping creation.');
    } else {
      throw e;
    }
  }

  await wait(2000);

  const attributes = [
    () => databases.createStringAttribute(databaseId, collectionId, 'title', 255, true),
    () => databases.createStringAttribute(databaseId, collectionId, 'description', 10000, true),
    () =>
      databases.createEnumAttribute(
        databaseId,
        collectionId,
        'category',
        ['energy', 'waste', 'mobility', 'biodiversity', 'water', 'food', 'climate', 'education', 'buildings'],
        true
      ),
    () => databases.createStringAttribute(databaseId, collectionId, 'department', 255, true),
    () =>
      databases.createEnumAttribute(
        databaseId,
        collectionId,
        'status',
        ['ongoing', 'completed', 'planned'],
        true
      ),
    () => databases.createStringAttribute(databaseId, collectionId, 'contactName', 255, true),
    () => databases.createEmailAttribute(databaseId, collectionId, 'contactEmail', true),
    () => databases.createDatetimeAttribute(databaseId, collectionId, 'startDate', true),
    () => databases.createStringAttribute(databaseId, collectionId, 'imageUrl', 2048, false),
    () => databases.createUrlAttribute(databaseId, collectionId, 'link', false),
    () => databases.createStringAttribute(databaseId, collectionId, 'aiSummary', 5000, false),
    () => databases.createIntegerAttribute(databaseId, collectionId, 'aiScore', false, 1, 100),
    () => databases.createStringAttribute(databaseId, collectionId, 'aiTags', 2000, false),
    () => databases.createStringAttribute(databaseId, collectionId, 'building', 255, false),
    () => databases.createIntegerAttribute(databaseId, collectionId, 'co2e', false),
    () => databases.createIntegerAttribute(databaseId, collectionId, 'base', false),
    () => databases.createIntegerAttribute(databaseId, collectionId, 'cost', false),
    () => databases.createIntegerAttribute(databaseId, collectionId, 'eur', false),
    () => databases.createStringAttribute(databaseId, collectionId, 'scores', 1000, false),
    () => databases.createStringAttribute(databaseId, collectionId, 'sdgs', 500, false),
    () => databases.createStringAttribute(databaseId, collectionId, 'synergies', 2000, false),
    () => databases.createStringAttribute(databaseId, collectionId, 'milestones', 2000, false)
  ];

  for (const createAttr of attributes) {
    try {
      await createAttr();
    } catch (e) {
      const msg = e?.message || String(e);
      if (!msg.includes('already exists')) {
        console.error('Error creating attribute:', msg);
      }
    }
    await wait(500);
  }

  console.log('All attributes created!');

  const indexes = [
    () => databases.createIndex(databaseId, collectionId, 'idx_category', DatabasesIndexType.Key, ['category']),
    () => databases.createIndex(databaseId, collectionId, 'idx_status', DatabasesIndexType.Key, ['status']),
    () => databases.createIndex(databaseId, collectionId, 'idx_department', DatabasesIndexType.Key, ['department'])
  ];

  for (const createIdx of indexes) {
    try {
      await createIdx();
    } catch (e) {
      const msg = e?.message || String(e);
      if (!msg.includes('already exists')) {
        console.error('Error creating index:', msg);
      }
    }
    await wait(500);
  }

  console.log('All indexes created!');
  console.log('Setup complete!');
}

main().catch((e) => {
  console.error('Setup failed:', e);
  process.exit(1);
});
