import { spawn } from 'child_process';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const backend = spawn(process.execPath, ['server.mjs'], { stdio: 'inherit' });
const frontend = spawn(npm, ['run', 'dev:frontend'], { stdio: 'inherit' });

const stop = () => {
  backend.kill();
  frontend.kill();
  process.exit();
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
backend.on('exit', (code) => { if (code && code !== 0) stop(); });
frontend.on('exit', (code) => { if (code && code !== 0) stop(); });
