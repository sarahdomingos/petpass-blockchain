'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CalendarDays, PawPrint, Plus, Syringe } from 'lucide-react';
import { WalletGate } from '@/components/WalletGate';
import { PetCard } from '@/components/PetCard';
import { IconTile } from '@/components/ui/IconTile';
import { fetchPetsByOwner, fetchVaccinations, friendlyError, type Pet, type Vaccination } from '@/lib/contract/petpass';
import { useWallet } from '@/lib/wallet/WalletProvider';
import { loadJSON, tones } from '@/lib/usePetData';
import type { VaccinationMetadata } from '@/lib/ipfs';
import { formatDay, shortHash, todayISO } from '@/lib/format';

export default function MyPetsPage() {
  return (
    <main className="page">
      <div className="page-head">
        <div>
          <p className="muted bold">Olá, tutor!</p>
          <h1>Meus pets</h1>
        </div>
        <Link className="btn dark" href="/pets/cadastrar">
          <Plus size={18} /> Cadastrar pet
        </Link>
      </div>
      <WalletGate>
        <Dashboard />
      </WalletGate>
    </main>
  );
}

type Data = {
  pets: Pet[];
  vaccinations: Map<string, Vaccination[]>;
  nextDose: { date: string; vaccine: string; pet: string } | null;
};

function Dashboard() {
  const { account } = useWallet();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!account) return;
    let cancelled = false;
    setData(null);
    setError(null);
    (async () => {
      const pets = await fetchPetsByOwner(account);
      const lists = await Promise.all(pets.map((p) => fetchVaccinations(p.id)));
      const vaccinations = new Map(pets.map((p, i) => [p.id.toString(), lists[i]]));
      // próxima dose: menor "nextDose" futura entre as vacinas dos pets
      const today = todayISO();
      let nextDose: Data['nextDose'] = null;
      for (const [i, pet] of pets.entries()) {
        for (const v of lists[i]) {
          const meta = await loadJSON<VaccinationMetadata>(v.metadataCID);
          if (meta?.nextDose && meta.nextDose >= today && (!nextDose || meta.nextDose < nextDose.date)) {
            nextDose = { date: meta.nextDose, vaccine: v.vaccineName, pet: pet.name };
          }
        }
      }
      if (!cancelled) setData({ pets, vaccinations, nextDose });
    })().catch((e) => !cancelled && setError(friendlyError(e)));
    return () => {
      cancelled = true;
    };
  }, [account]);

  if (error) return <p className="tx-status tone-error">{error}</p>;
  if (!data) return <p className="muted">Carregando seus pets…</p>;

  const allVaccinations = [...data.vaccinations.values()].flat();
  const recent = allVaccinations.sort((a, b) => Number(b.timestamp - a.timestamp)).slice(0, 5);
  const petName = (id: bigint) => data.pets.find((p) => p.id === id)?.name ?? `#${id}`;

  return (
    <>
      <div className="three-col">
        <div className="stat tone-cyan">
          <div className="row between">
            <span className="bold">Pets registrados</span>
            <IconTile icon={PawPrint} size={44} />
          </div>
          <span className="value">{data.pets.length}</span>
        </div>
        <div className="stat tone-pink">
          <div className="row between">
            <span className="bold">Vacinas on-chain</span>
            <IconTile icon={Syringe} size={44} />
          </div>
          <span className="value">{allVaccinations.length}</span>
        </div>
        <div className="stat tone-lime">
          <div className="row between">
            <span className="bold">Próxima dose</span>
            <IconTile icon={CalendarDays} size={44} />
          </div>
          <span className="value">{data.nextDose ? formatDay(data.nextDose.date).slice(0, 6) : '—'}</span>
          {data.nextDose && (
            <span className="small bold">
              {data.nextDose.vaccine} · {data.nextDose.pet}
            </span>
          )}
        </div>
      </div>

      <h2>Seus pets</h2>
      <div className="pet-grid">
        {data.pets.map((pet) => (
          <PetCard key={pet.id.toString()} pet={pet} vaccineCount={data.vaccinations.get(pet.id.toString())?.length} />
        ))}
        <Link href="/pets/cadastrar" className="add-card">
          <IconTile icon={Plus} tone="sand" />
          Cadastrar pet
        </Link>
      </div>

      <section className="card tone-white">
        <h3>Atividade recente</h3>
        {recent.length === 0 ? (
          <p className="muted">Nenhuma vacina registrada ainda. Quando um veterinário registrar, ela aparece aqui.</p>
        ) : (
          <div className="stack">
            {recent.map((v, i) => (
              <Link key={v.id.toString()} href={`/pets/${v.petId}`} className="row gap-16">
                <IconTile icon={Syringe} size={48} tone={`${tones[i % tones.length]}-soft` as 'pink-soft'} />
                <div className="grow">
                  <p className="bold">
                    {v.vaccineName} registrada para {petName(v.petId)}
                  </p>
                  <p className="muted small mono">
                    {formatDay(v.timestamp)} · hash {shortHash(v.recordHash)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
