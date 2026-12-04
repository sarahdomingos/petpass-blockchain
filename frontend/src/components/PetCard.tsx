'use client';

import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import type { Pet } from '@/lib/contract/petpass';
import { toneFor, usePetMetadata } from '@/lib/usePetData';
import { PetAvatar } from './PetAvatar';

export function PetCard({ pet, vaccineCount }: { pet: Pet; vaccineCount?: number }) {
  const meta = usePetMetadata(pet.metadataCID);
  const tone = toneFor(pet.id);
  const details = [pet.species, meta?.breed].filter(Boolean).join(' · ');
  return (
    <Link href={`/pets/${pet.id}`} className={`pet-card tone-${tone}-soft`}>
      <div className="row between start">
        <PetAvatar image={meta?.image} size={72} alt={`Foto de ${pet.name}`} />
        <span className="pill mono small">NFT #{pet.id.toString()}</span>
      </div>
      <div>
        <h3 className="pet-name">{pet.name || 'Sem nome'}</h3>
        <p className="muted">{details}</p>
      </div>
      <div className="row between">
        <span className="row gap-6 bold">
          <ShieldCheck size={18} />
          {vaccineCount === undefined ? '…' : `${vaccineCount} ${vaccineCount === 1 ? 'vacina' : 'vacinas'}`}
        </span>
        <span className="round-btn dark" aria-hidden>
          <ArrowRight size={18} />
        </span>
      </div>
    </Link>
  );
}
