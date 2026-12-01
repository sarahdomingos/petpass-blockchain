// Copia a ABI do contrato compilado para o frontend.
// Rode depois de `pnpm contracts:compile` sempre que o contrato mudar.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const artifact = resolve(here, '../../contracts/artifacts/contracts/PetPass.sol/PetPass.json');
const target = resolve(here, '../src/lib/contract/PetPass.abi.json');

const { abi } = JSON.parse(readFileSync(artifact, 'utf8'));
writeFileSync(target, JSON.stringify(abi, null, 2) + '\n');
console.log(`ABI atualizada em ${target} (${abi.length} entradas)`);
