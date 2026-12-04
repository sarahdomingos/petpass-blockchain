'use client';

import { useEffect, useState } from 'react';
import { fetchJSON, type PetMetadata, type VaccinationMetadata } from '@/lib/ipfs';

// CIDs são imutáveis, então dá pra guardar em memória sem expirar.
const cache = new Map<string, Promise<unknown>>();

export function loadJSON<T>(cid: string): Promise<T | null> {
  if (!cache.has(cid)) cache.set(cid, fetchJSON<T>(cid));
  return cache.get(cid) as Promise<T | null>;
}

function useJSON<T>(cid: string | undefined | null): T | null | undefined {
  const [data, setData] = useState<T | null | undefined>(undefined);
  useEffect(() => {
    if (!cid) {
      setData(null);
      return;
    }
    let cancelled = false;
    setData(undefined);
    loadJSON<T>(cid).then((d) => !cancelled && setData(d));
    return () => {
      cancelled = true;
    };
  }, [cid]);
  return data;
}

/** undefined = carregando, null = sem metadados legíveis. */
export const usePetMetadata = (cid?: string | null) => useJSON<PetMetadata>(cid);
export const useVaccinationMetadata = (cid?: string | null) => useJSON<VaccinationMetadata>(cid);

export const tones = ['yellow', 'pink', 'cyan', 'lime'] as const;
export type Tone = (typeof tones)[number];
export const toneFor = (n: bigint | number) => tones[Number(n) % tones.length];
