import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

// Ensure the directory containing the active node executable is on PATH
const nodeDir = path.dirname(process.execPath);
const envWithNode = {
  ...process.env,
  PATH: `${nodeDir}:${process.env.PATH || ''}`,
};

function startProcess(name, colorCode, args) {
  const child = spawn('npm', args, {
    cwd: ROOT_DIR,
    env: envWithNode,
    stdio: ['inherit', 'pipe', 'pipe'],
  });

  const prefix = `\x1b[${colorCode}m[${name}]\x1b[0m `;
  child.stdout.on('data', (chunk) => {
    for (const line of chunk.toString().split('\n')) {
      if (line) process.stdout.write(`${prefix}${line}\n`);
    }
  });
  child.stderr.on('data', (chunk) => {
    for (const line of chunk.toString().split('\n')) {
      if (line) process.stderr.write(`${prefix}${line}\n`);
    }
  });

  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`${prefix}exited with code ${code}`);
    }
  });

  return child;
}

const server = startProcess('server', '32', ['--prefix', 'server', 'run', 'dev']);
const client = startProcess('client', '36', ['--prefix', 'client', 'run', 'dev']);

function shutdown() {
  server.kill('SIGTERM');
  client.kill('SIGTERM');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
