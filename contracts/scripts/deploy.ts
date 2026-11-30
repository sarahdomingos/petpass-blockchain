import { network } from 'hardhat';

async function main() {
  console.log(`Rede selecionada: ${network.name}`);
  // TODO: implementar deploy alternativo sem Hardhat Ignition, se necessário.
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
