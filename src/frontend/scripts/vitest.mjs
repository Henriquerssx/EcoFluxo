// Roda o Vitest com a letra do drive em maiúscula no diretório atual (Windows). Com "c:\..." no
// terminal e "C:/..." nos caminhos resolvidos, o Vitest carrega o próprio módulo duas vezes e os testes
// falham com "failed to find the current suite". Em Linux/macOS não muda nada.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cwd = process.cwd().replace(/^[a-z]:/, (d) => d.toUpperCase());
const maiuscula = (p) => p.replace(/^[a-z]:/, (d) => d.toUpperCase());
const cli = maiuscula(fileURLToPath(new URL('../node_modules/vitest/vitest.mjs', import.meta.url)));
const r = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], { cwd, stdio: 'inherit' });
process.exit(r.status ?? 1);
