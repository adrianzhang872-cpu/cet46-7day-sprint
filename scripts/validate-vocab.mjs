import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataRoot = path.resolve(__dirname, '../src/data');

const requiredFields = ['id', 'word', 'phonetic', 'pos', 'meaning', 'example', 'exampleCn'];
const globalIds = new Set();
let hasError = false;

for (const level of ['cet4', 'cet6']) {
  const levelDir = path.join(dataRoot, level);
  const seenWords = new Set();
  let levelTotal = 0;

  for (let day = 1; day <= 7; day++) {
    const filePath = path.join(levelDir, `day${day}.json`);
    if (!fs.existsSync(filePath)) {
      console.error(`Missing file: ${filePath}`);
      hasError = true;
      continue;
    }

    const items = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    if (!Array.isArray(items) || items.length !== 50) {
      console.error(`${level}/day${day}.json has ${items?.length} words (expected 50)`);
      hasError = true;
    }

    items.forEach((item, idx) => {
      for (const field of requiredFields) {
        if (typeof item[field] !== 'string' || item[field].trim() === '') {
          console.error(`${level}/day${day}.json[${idx}] missing or empty "${field}"`);
          hasError = true;
        }
      }

      const idKey = item.id.trim();
      if (globalIds.has(idKey)) {
        console.error(`Duplicate global id "${idKey}" in ${level}/day${day}.json[${idx}]`);
        hasError = true;
      }
      globalIds.add(idKey);

      const wordKey = item.word.trim().toLowerCase();
      if (seenWords.has(wordKey)) {
        console.error(`Duplicate word "${item.word}" in ${level}/day${day}.json[${idx}]`);
        hasError = true;
      }
      seenWords.add(wordKey);
    });

    levelTotal += items.length;
  }

  console.log(`${level.toUpperCase()}: ${levelTotal} words OK (7 days × 50)`);
  if (levelTotal !== 350) hasError = true;
}

if (hasError) {
  process.exit(1);
}

console.log('✅ Validated both CET-4 (350 words) and CET-6 (350 words): 700 total, 0 duplicates, 0 empty fields.');
