#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const targets = [
  path.join(projectRoot, 'node_modules', '.prisma', 'client', 'query_engine-windows.dll.node'),
  path.join(projectRoot, 'node_modules', '.prisma', 'client'),
  path.join(projectRoot, 'node_modules', '.prisma'),
  path.join(projectRoot, 'node_modules', '@prisma', 'engines'),
];

function rmSyncSafe(target) {
  try {
    if (!fs.existsSync(target)) return;
    const stat = fs.lstatSync(target);
    if (stat.isDirectory()) {
      fs.rmSync(target, { recursive: true, force: true });
    } else {
      fs.rmSync(target, { force: true });
    }
    console.log(`[clean] removed: ${target}`);
  } catch (err) {
    console.warn(`[clean] could not remove ${target}: ${err.message}`);
  }
}

console.log('Prisma clean: removing cached engines and client folders...');
for (const t of targets) rmSyncSafe(t);

// Also remove any leftover temp *.tmp files in client folder
try {
  const clientDir = path.join(projectRoot, 'node_modules', '.prisma', 'client');
  if (fs.existsSync(clientDir)) {
    for (const f of fs.readdirSync(clientDir)) {
      if (f.endsWith('.tmp') || f.includes('.tmp')) {
        rmSyncSafe(path.join(clientDir, f));
      }
    }
  }
} catch (err) {
  console.warn('[clean] temp cleanup warning:', err.message);
}

console.log('Prisma clean completed.');
