export function shortAddress(address: string, size = 4): string {
  if (!address) return '';
  return `${address.slice(0, 2 + size)}…${address.slice(-size)}`;
}

export function shortHash(hash: string, size = 6): string {
  if (!hash) return '';
  if (hash.length <= size * 2 + 3) return hash;
  return `${hash.slice(0, 2 + size)}…${hash.slice(-size)}`;
}

export function formatDateTime(timestampSeconds: bigint | number): string {
  const ms = Number(timestampSeconds) * 1000;
  return new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

/** Formata uma data ISO (aaaa-mm-dd) ou timestamp em "12 mar 2026". */
export function formatDay(value: string | bigint | number): string {
  const date =
    typeof value === 'string'
      ? new Date(value.length === 10 ? `${value}T12:00:00` : value)
      : new Date(Number(value) * 1000);
  if (Number.isNaN(date.getTime())) return '—';
  return date
    .toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
    .replace(/\./g, '')
    .replace(/ de /g, ' ');
}

/** Idade aproximada a partir da data de nascimento (aaaa-mm-dd). */
export function formatAge(birthDate?: string): string | null {
  if (!birthDate) return null;
  const birth = new Date(`${birthDate}T12:00:00`);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let months = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  if (now.getDate() < birth.getDate()) months -= 1;
  if (months < 0) return null;
  if (months < 12) return months <= 1 ? `${Math.max(months, 0)} mês` : `${months} meses`;
  const years = Math.floor(months / 12);
  return years === 1 ? '1 ano' : `${years} anos`;
}

export function todayISO(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
