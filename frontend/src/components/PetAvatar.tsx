'use client';

import { PawPrint } from 'lucide-react';
import { useState } from 'react';
import { ipfsUrl } from '@/lib/config';

/** Foto do pet (do IPFS) ou, se não houver, uma pata num círculo colorido. */
export function PetAvatar({ image, size = 64, tone = 'white', alt }: { image?: string; size?: number; tone?: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  const showImage = image && !failed;
  return (
    <span className={`pet-avatar tone-${tone}`} style={{ width: size, height: size }}>
      {showImage ? (
        <img src={ipfsUrl(image)} alt={alt} onError={() => setFailed(true)} />
      ) : (
        <PawPrint size={Math.round(size * 0.46)} aria-hidden />
      )}
    </span>
  );
}
