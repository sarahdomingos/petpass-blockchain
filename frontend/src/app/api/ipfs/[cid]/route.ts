import { NextResponse } from 'next/server';
import { isValidCid, readLocal } from '@/lib/server/ipfs-store';

export const runtime = 'nodejs';

/**
 * Abre um CID: serve do armazenamento local (modo de desenvolvimento) se existir,
 * senão redireciona para o gateway IPFS configurado.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ cid: string }> }) {
  const { cid } = await params;
  if (!isValidCid(cid)) return NextResponse.json({ error: 'CID inválido.' }, { status: 400 });

  const local = await readLocal(cid);
  if (local) {
    return new NextResponse(Buffer.from(local.bytes), {
      headers: {
        'Content-Type': local.contentType,
        // conteúdo endereçado por hash nunca muda
        'Cache-Control': 'public, max-age=31536000, immutable'
      }
    });
  }

  const gateway = process.env.NEXT_PUBLIC_IPFS_GATEWAY ?? 'https://gateway.pinata.cloud/ipfs/';
  return NextResponse.redirect(gateway + cid, 302);
}
