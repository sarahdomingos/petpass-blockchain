export function shortAddress(address: string, size = 4): string {
  if (!address) return '';
  return `${address.slice(0, 2 + size)}…${address.slice(-size)}`;
}

export function shortHash(hash: string, size = 6): string {
  if (!hash) return '';
  return `${hash.slice(0, 2 + size)}…${hash.slice(-size)}`;
}

export function formatDate(timestampSeconds: bigint | number): string {
  const ms = Number(timestampSeconds) * 1000;
  return new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}
