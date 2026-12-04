import { keccak256 } from 'ethers';
import { bareCid, ipfsUrl } from '@/lib/config';

/** Metadados do pet guardados no IPFS (o CID deles vai para o contrato). */
export type PetMetadata = {
  name: string;
  species: string;
  breed?: string;
  birthDate?: string; // aaaa-mm-dd
  image?: string; // ipfs://<cid>
  updatedAt?: string;
};

/** Metadados de uma vacinação guardados no IPFS. */
export type VaccinationMetadata = {
  vaccine: string;
  lot?: string;
  appliedAt?: string; // aaaa-mm-dd
  nextDose?: string; // aaaa-mm-dd
  notes?: string;
  proof?: string; // ipfs://<cid> do comprovante
  proofName?: string;
  proofHash?: string; // keccak256 do arquivo do comprovante (o mesmo valor do recordHash on-chain)
};

async function postFile(blob: Blob, name: string): Promise<string> {
  const form = new FormData();
  form.append('file', blob, name);
  const res = await fetch('/api/ipfs', { method: 'POST', body: form });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? 'Falha ao enviar para o IPFS.');
  return json.cid as string;
}

export function uploadFile(file: File): Promise<string> {
  return postFile(file, file.name);
}

export function uploadJSON(data: unknown, name: string): Promise<string> {
  return postFile(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), name);
}

/** Busca e interpreta um JSON no IPFS. Devolve null se não for JSON (ex.: CID antigo digitado à mão). */
export async function fetchJSON<T>(cid: string): Promise<T | null> {
  if (!cid) return null;
  try {
    const res = await fetch(ipfsUrl(bareCid(cid)));
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** keccak256 dos bytes do arquivo — é esse valor que fica on-chain como recordHash. */
export async function hashFile(file: Blob): Promise<string> {
  return keccak256(new Uint8Array(await file.arrayBuffer()));
}

export const toIpfsUri = (cid: string) => `ipfs://${bareCid(cid)}`;
