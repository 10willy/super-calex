#!/usr/bin/env node
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { setTimeout as wait } from 'timers/promises';
import os from 'os';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const enginesDir = path.join(os.homedir(), '.prisma-engines');

// Ensure engines directory exists
try {
  if (!fs.existsSync(enginesDir)) {
    fs.mkdirSync(enginesDir, { recursive: true });
  }
} catch (e) {
  console.warn('[prisma:generate] warning creating engines dir:', e?.message || e);
}

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      stdio: 'inherit',
      shell: true,
      cwd: projectRoot,
      env: {
        ...process.env,
        PRISMA_ENGINES_DIR: enginesDir,
        PRISMA_CLI_QUERY_ENGINE_TYPE: 'binary',
        PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING: '1',
      },
      ...opts,
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(' ')} exited with code ${code}`));
    });
  });
}

async function prismaClean() {
  await run('node', ['scripts/prisma-clean.mjs']);
}

async function generateOnce() {
  await run('npx', ['--yes', 'prisma', 'generate']);
}

function isEpermRename(error) {
  const msg = String(error?.message || error || '');
  return /EPERM/i.test(msg) || /operation not permitted/i.test(msg) || /rename .*query_engine.*\.tmp/i.test(msg);
}

(async () => {
  const maxAttempts = 5;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(`[prisma:generate] attempt ${attempt}/${maxAttempts}`);
      if (attempt > 1) {
        // extra clean between retries
        await prismaClean();
        const backoffMs = Math.min(5000, attempt * 750);
        console.log(`[prisma:generate] waiting ${backoffMs}ms before retry...`);
        await wait(backoffMs);
      }
      await generateOnce();
      console.log('[prisma:generate] success');
      process.exit(0);
    } catch (err) {
      if (isEpermRename(err)) {
        console.warn(`[prisma:generate] EPERM/rename issue detected on attempt ${attempt}. Retrying...`);
        continue;
      }
      console.error('[prisma:generate] failed with unexpected error:', err?.message || err);
      process.exit(1);
    }
  }
  console.error('[prisma:generate] giving up after maximum retries.');
  process.exit(2);
})();
