import { network } from 'hardhat';

async function main() {
  console.log(`Verificação na rede: ${network.name}`);
  // TODO: implementar verificação do contrato na Etherscan.
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
