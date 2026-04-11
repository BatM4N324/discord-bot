#!/usr/bin/env node
// Entry point for the Discord Moderation Bot.
// Launches the TypeScript source via tsx (no separate compile step needed).

import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const tsxBin = path.join(__dirname, 'node_modules', '.bin', 'tsx');
const entry = path.join(__dirname, 'src', 'index.ts');

const child = spawn(tsxBin, [entry], {
  stdio: 'inherit',
  env: process.env,
});

child.on('exit', (code) => process.exit(code ?? 0));
child.on('error', (err) => {
  console.error('Failed to start bot process:', err.message);
  process.exit(1);
});

