import 'server-only';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CID } from 'multiformats/cid';
import * as raw from 'multiformats/codecs/raw';
import { sha256 } from 'multiformats/hashes/sha2';

/**
 * Armazenamento de arquivos no IPFS.
 *
 * - Com PINATA_JWT configurado: envia o arquivo para o Pinata e devolve o CID real da rede IPFS.
 * - Sem PINATA_JWT (modo local de desenvolvimento): calcula um CID v1 real (sha-256, codec raw)
 *   e guarda o arquivo em frontend/.ipfs-dev/. O CID é válido, mas o arquivo não é publicado na rede.
 */

const LOCAL_DIR = join(process.cwd(), '.ipfs-dev');
const CID_RE = /^[a-zA-Z0-9]{20,100}$/;

export type StoreMode = 'pinata' | 'local';

export function storeMode(): StoreMode {
  return process.env.PINATA_JWT ? 'pinata' : 'local';
}

export async function storeBytes(bytes: Uint8Array, name: string, contentType: string): Promise<{ cid: string; mode: StoreMode }> {
  if (storeMode() === 'pinata') {
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(bytes)], { type: contentType }), name);
    form.append('pinataMetadata', JSON.stringify({ name }));
    form.append('pinataOptions', JSON.stringify({ cidVersion: 1 }));
    const res = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.PINATA_JWT}` },
      body: form
    });
    if (!res.ok) {
      throw new Error(`Pinata respondeu ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }
    const json = (await res.json()) as { IpfsHash: string };
    return { cid: json.IpfsHash, mode: 'pinata' };
  }

  const digest = await sha256.digest(bytes);
  const cid = CID.create(1, raw.code, digest).toString();
  await mkdir(LOCAL_DIR, { recursive: true });
  await writeFile(join(LOCAL_DIR, cid), bytes);
  await writeFile(join(LOCAL_DIR, `${cid}.meta.json`), JSON.stringify({ name, contentType }));
  return { cid, mode: 'local' };
}

export async function readLocal(cid: string): Promise<{ bytes: Uint8Array; contentType: string } | null> {
  if (!CID_RE.test(cid)) return null;
  try {
    const bytes = await readFile(join(LOCAL_DIR, cid));
    let contentType = 'application/octet-stream';
    try {
      contentType = JSON.parse(await readFile(join(LOCAL_DIR, `${cid}.meta.json`), 'utf8')).contentType ?? contentType;
    } catch {
      // sem metadados: mantém o tipo genérico
    }
    return { bytes: new Uint8Array(bytes), contentType };
  } catch {
    return null;
  }
}

export function isValidCid(cid: string): boolean {
  return CID_RE.test(cid);
}
