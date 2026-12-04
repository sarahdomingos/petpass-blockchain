'use client';

import { FileText, Syringe } from 'lucide-react';
import type { Vaccination } from '@/lib/contract/petpass';
import { ipfsUrl } from '@/lib/config';
import { formatDay, shortAddress } from '@/lib/format';
import { tones, useVaccinationMetadata } from '@/lib/usePetData';
import { CheckCircle } from './ui/CheckCircle';
import { IconTile } from './ui/IconTile';

/** Card colorido de uma vacina do histórico. */
export function VaccineCard({ vaccination, index, children }: { vaccination: Vaccination; index: number; children?: React.ReactNode }) {
  const meta = useVaccinationMetadata(vaccination.metadataCID);
  const tone = tones[(index + 1) % tones.length];
  const day = meta?.appliedAt ? formatDay(meta.appliedAt) : formatDay(vaccination.timestamp);
  const parts = [day, `Vet ${shortAddress(vaccination.veterinarian)}`, meta?.lot ? `Lote ${meta.lot}` : null].filter(Boolean);

  return (
    <div className={`vaccine-card tone-${tone}-soft`}>
      <div className="row gap-16">
        <IconTile icon={Syringe} size={56} />
        <div className="grow">
          <h4>{vaccination.vaccineName}</h4>
          <p className="muted small">{parts.join(' · ')}</p>
        </div>
        {meta?.proof && (
          <a className="pill small bold" href={ipfsUrl(meta.proof)} target="_blank" rel="noreferrer">
            <FileText size={16} /> Comprovante
          </a>
        )}
        <CheckCircle tone={tone} />
      </div>
      {children}
    </div>
  );
}
