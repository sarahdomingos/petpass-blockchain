import { NextResponse } from 'next/server';
import { storeBytes } from '@/lib/server/ipfs-store';

export const runtime = 'nodejs';

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

/** Recebe um arquivo (multipart, campo "file") e devolve o CID no IPFS. */
export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof Blob)) {
      return NextResponse.json({ error: 'Envie um arquivo no campo "file".' }, { status: 400 });
    }
    if (file.size === 0) return NextResponse.json({ error: 'O arquivo está vazio.' }, { status: 400 });
    if (file.size > MAX_BYTES) return NextResponse.json({ error: 'O arquivo passa de 10 MB.' }, { status: 413 });

    const name = file instanceof File && file.name ? file.name : 'arquivo';
    const bytes = new Uint8Array(await file.arrayBuffer());
    const result = await storeBytes(bytes, name, file.type || 'application/octet-stream');
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Falha ao enviar para o IPFS.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
