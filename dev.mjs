import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));
const angularCli = fileURLToPath(
  new URL('./node_modules/@angular/cli/bin/ng.js', import.meta.url),
);
const children = [];
let stopping = false;

function stopChildren(signal = 'SIGTERM') {
  if (stopping) {
    return;
  }
  stopping = true;

  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill(signal);
    }
  }
}

function startChild(name, args) {
  const child = spawn(process.execPath, args, {
    cwd: projectRoot,
    stdio: 'inherit',
  });
  children.push(child);

  child.on('error', (error) => {
    console.error(`Could not start ${name}.`, error);
    process.exitCode = 1;
    stopChildren();
  });

  child.on('exit', (code) => {
    if (!stopping) {
      process.exitCode = code ?? 1;
      stopChildren();
    }
  });
}

process.on('SIGINT', () => stopChildren('SIGINT'));
process.on('SIGTERM', () => stopChildren('SIGTERM'));

startChild('the game assistant API', [
  '--env-file-if-exists=.env.local',
  'server.mjs',
]);
startChild('the Angular development server', [
  angularCli,
  'serve',
  '--host',
  'localhost',
  '--proxy-config',
  'proxy.conf.json',
]);
