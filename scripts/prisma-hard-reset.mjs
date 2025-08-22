#!/usr/bin/env node
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: 'inherit', shell: true, cwd: projectRoot, ...opts });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(' ')} exited with code ${code}`));
    });
  });
}

(async () => {
  try {
    console.log('[prisma:hard-reset] cleaning cached client and engines...');
    await run('node', ['scripts/prisma-clean.mjs']);

    console.log('[prisma:hard-reset] rebuilding Prisma packages...');
    // Rebuild native parts to ensure correct binaries
    await run('npm', ['rebuild', '@prisma/client', 'prisma']);

    console.log('[prisma:hard-reset] generating client with retries...');
    await run('node', ['scripts/prisma-generate-safe.mjs']);

    console.log('[prisma:hard-reset] done');
  } catch (err) {
    console.error('[prisma:hard-reset] failed:', err?.message || err);
    process.exit(1);
  }
})();
