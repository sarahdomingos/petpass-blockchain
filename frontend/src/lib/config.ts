// Configuração lida das variáveis NEXT_PUBLIC_* (ver .env.example).
export const config = {
  contractAddress: process.env.NEXT_PUBLIC_PETPASS_ADDRESS ?? '',
  chainId: Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? 31337),
  rpcUrl: process.env.NEXT_PUBLIC_RPC_URL ?? 'http://127.0.0.1:8545',
  ipfsGateway: process.env.NEXT_PUBLIC_IPFS_GATEWAY ?? 'https://ipfs.io/ipfs/'
};

export const networkNames: Record<number, string> = {
  31337: 'Hardhat (local)',
  11155111: 'Sepolia'
};

export function networkName(chainId: number | null): string {
  if (chainId === null) return '—';
  return networkNames[chainId] ?? `Rede ${chainId}`;
}

export function ipfsUrl(cid: string): string {
  return config.ipfsGateway + cid.replace(/^ipfs:\/\//, '');
}
