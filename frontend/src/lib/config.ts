// Configuração lida das variáveis NEXT_PUBLIC_* (ver .env.example).
export const config = {
  contractAddress: process.env.NEXT_PUBLIC_PETPASS_ADDRESS ?? '',
  chainId: Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? 31337),
  rpcUrl: process.env.NEXT_PUBLIC_RPC_URL ?? 'http://127.0.0.1:8545',
  deployBlock: Number(process.env.NEXT_PUBLIC_DEPLOY_BLOCK ?? 0)
};

export const networkNames: Record<number, string> = {
  31337: 'Hardhat (local)',
  11155111: 'Sepolia'
};

export function networkName(chainId: number | null): string {
  if (chainId === null) return '—';
  return networkNames[chainId] ?? `Rede ${chainId}`;
}

/** Remove o prefixo ipfs:// se houver. */
export function bareCid(cidOrUri: string): string {
  return cidOrUri.replace(/^ipfs:\/\//, '');
}

/**
 * URL para abrir um CID no navegador.
 * Passa pela rota /api/ipfs/<cid>, que serve o arquivo do armazenamento local
 * (modo de desenvolvimento) ou redireciona para o gateway configurado.
 */
export function ipfsUrl(cidOrUri: string): string {
  return `/api/ipfs/${bareCid(cidOrUri)}`;
}

export function explorerTxUrl(hash: string): string | null {
  if (config.chainId === 11155111) return `https://sepolia.etherscan.io/tx/${hash}`;
  return null;
}
