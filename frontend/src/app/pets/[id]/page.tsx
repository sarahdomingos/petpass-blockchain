'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Box, CalendarDays, Camera, Check, Copy, Share2, ShieldCheck } from 'lucide-react';
import { PetAvatar } from '@/components/PetAvatar';
import { VaccineCard } from '@/components/VaccineCard';
import { FileDrop } from '@/components/ui/FileDrop';
import { IconTile } from '@/components/ui/IconTile';
import { CheckCircle } from '@/components/ui/CheckCircle';
import { TxStatusBox } from '@/components/ui/TxStatusBox';
import { fetchPet, fetchVaccinations, friendlyError, updatePetMetadata, type Pet, type Vaccination } from '@/lib/contract/petpass';
import { toIpfsUri, uploadFile, uploadJSON, type PetMetadata, type VaccinationMetadata } from '@/lib/ipfs';
import { loadJSON, toneFor, usePetMetadata } from '@/lib/usePetData';
import { useWallet } from '@/lib/wallet/WalletProvider';
import { useTx } from '@/lib/useTx';
import { config, ipfsUrl, networkName } from '@/lib/config';
import { formatAge, formatDay, shortAddress, shortHash, todayISO } from '@/lib/format';

// Página pública: a leitura usa o RPC configurado, sem precisar de carteira.
export default function PetDetailsPage() {
  const params = useParams<{ id: string }>();
  const { account } = useWallet();
  const [pet, setPet] = useState<Pet | null>(null);
  const [vaccinations, setVaccinations] = useState<Vaccination[] | null>(null);
  const [next, setNext] = useState<{ date: string; vaccine: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const meta = usePetMetadata(pet?.metadataCID);

  const petId = /^\d+$/.test(params.id) ? BigInt(params.id) : null;

  const load = useCallback(async () => {
    if (petId === null) {
      setError('ID de pet inválido.');
      return;
    }
    try {
      const [p, v] = await Promise.all([fetchPet(petId), fetchVaccinations(petId)]);
      setPet(p);
      setVaccinations(v);
      const today = todayISO();
      let n: { date: string; vaccine: string } | null = null;
      for (const vac of v) {
        const m = await loadJSON<VaccinationMetadata>(vac.metadataCID);
        if (m?.nextDose && m.nextDose >= today && (!n || m.nextDose < n.date)) n = { date: m.nextDose, vaccine: vac.vaccineName };
      }
      setNext(n);
    } catch (e) {
      setError(friendlyError(e));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  const isTutor = !!(pet && account && pet.currentTutor.toLowerCase() === account.toLowerCase());
  const tone = pet ? toneFor(pet.id) : 'yellow';

  if (error) {
    return (
      <main className="page">
        <BackLink />
        <p className="tx-status tone-error">{error}</p>
      </main>
    );
  }
  if (!pet || !vaccinations) {
    return (
      <main className="page">
        <BackLink />
        <p className="muted">Carregando…</p>
      </main>
    );
  }

  const age = formatAge(meta?.birthDate);

  return (
    <main className="page">
      <div className="page-head">
        <div className="title">
          <BackLink />
          <PetAvatar image={meta?.image} size={104} tone={tone} alt={`Foto de ${pet.name}`} />
          <div className="stack" style={{ gap: 6 }}>
            <div className="row wrap">
              <h1>{pet.name || 'Sem nome'}</h1>
              <span className="pill">
                <Box size={16} /> NFT #{pet.id.toString()}
              </span>
            </div>
            <p className="mono muted small break">
              Tutor: {shortAddress(pet.currentTutor, 6)} {isTutor && '(você)'}
            </p>
          </div>
        </div>
        <ShareButton petId={pet.id} />
      </div>

      <div className="row wrap">
        <InfoPill label="Espécie" value={pet.species || '—'} />
        {meta?.breed && <InfoPill label="Raça" value={meta.breed} />}
        {age && <InfoPill label="Idade" value={age} />}
        <InfoPill label="Vacinas" value={`${vaccinations.length} on-chain`} />
        <InfoPill label="Cadastrado em" value={formatDay(pet.createdAt)} />
      </div>

      <div className="two-col">
        <section className="stack">
          <div className="row between wrap">
            <h2>Histórico vacinal</h2>
            {vaccinations.length > 0 && (
              <span className="pill tone-lime-soft">
                <ShieldCheck size={16} /> Registros on-chain
              </span>
            )}
          </div>
          {vaccinations.length === 0 && (
            <div className="card compact tone-white">
              <p className="muted">Nenhuma vacina registrada ainda. Leve o pet a um veterinário autorizado pelo PetPass.</p>
            </div>
          )}
          {vaccinations.map((v, i) => (
            <VaccineCard key={v.id.toString()} vaccination={v} index={i} />
          ))}
          {next && (
            <div className="vaccine-card tone-lime">
              <div className="row gap-16">
                <IconTile icon={CalendarDays} />
                <div className="grow">
                  <h4>Reforço · {next.vaccine}</h4>
                  <p className="small bold">Próxima dose prevista</p>
                </div>
                <CheckCircle checked={false} />
              </div>
              <p>Leve o {pet.name} à clínica até a data abaixo. Depois da aplicação, o veterinário registra a dose e ela aparece aqui.</p>
              <span className="pill" style={{ justifySelf: 'start' }}>
                <CalendarDays size={16} /> {formatDay(next.date)}
              </span>
            </div>
          )}
        </section>

        <aside className="stack-lg">
          {isTutor && <ChangePhoto pet={pet} meta={meta ?? null} onDone={load} />}
          <div className="card compact tone-white">
            <h3>Dados on-chain</h3>
            <div className="kv">
              <span>Contrato</span>
              <span className="mono">{shortAddress(config.contractAddress)}</span>
            </div>
            <div className="kv">
              <span>Token ID</span>
              <span className="mono">{pet.id.toString()}</span>
            </div>
            <div className="kv">
              <span>Rede</span>
              <span>{networkName(config.chainId)}</span>
            </div>
            <div className="kv">
              <span>Metadados</span>
              <a className="mono" href={ipfsUrl(pet.metadataCID)} target="_blank" rel="noreferrer">
                {shortHash(pet.metadataCID, 6)}
              </a>
            </div>
          </div>
          <div className="card compact tone-ink">
            <IconTile icon={Share2} tone="pink" size={48} />
            <h3>Verificação pública</h3>
            <p className="small">Compartilhe o link e qualquer pessoa confere o histórico, sem login.</p>
            <Link className="mono small" style={{ color: 'var(--pink)' }} href={`/verificar?pet=${pet.id}`}>
              /verificar?pet={pet.id.toString()}
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}

function BackLink() {
  return (
    <Link href="/pets" className="round-btn light lg" aria-label="Voltar para Meus pets">
      <ArrowLeft size={22} />
    </Link>
  );
}

function InfoPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="info-pill">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ShareButton({ petId }: { petId: bigint }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="btn dark"
      onClick={async () => {
        const url = `${window.location.origin}/verificar?pet=${petId}`;
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          window.prompt('Copie o link de verificação:', url);
        }
      }}
    >
      {copied ? <Check size={18} /> : <Copy size={18} />}
      {copied ? 'Link copiado!' : 'Compartilhar verificação'}
    </button>
  );
}

/** Troca a foto: envia a nova imagem e um novo JSON de metadados, e chama updatePetMetadata. */
function ChangePhoto({ pet, meta, onDone }: { pet: Pet; meta: PetMetadata | null; onDone: () => void }) {
  const { provider } = useWallet();
  const { status, run, busy, reset } = useTx();
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);

  if (!open) {
    return (
      <button className="btn pink" onClick={() => setOpen(true)}>
        <Camera size={18} /> Trocar foto do pet
      </button>
    );
  }

  return (
    <div className="card compact tone-pink-soft">
      <h3>Trocar foto</h3>
      <FileDrop file={photo} onChange={setPhoto} accept="image/*" kind="image" title="Escolha a nova foto" hint="Ela substitui a foto atual" tone="pink" />
      <TxStatusBox status={status} />
      <div className="actions">
        <button
          className="btn light small"
          onClick={() => {
            setOpen(false);
            setPhoto(null);
            reset();
          }}
        >
          Cancelar
        </button>
        <button
          className="btn dark small"
          disabled={!photo || busy || !provider}
          onClick={async () => {
            if (!photo || !provider) return;
            const ok = await run(
              async (h) => {
                h.step('Enviando a nova foto para o IPFS…');
                const image = toIpfsUri(await uploadFile(photo));
                h.step('Atualizando os metadados no IPFS…');
                const next: PetMetadata = {
                  name: meta?.name ?? pet.name,
                  species: meta?.species ?? pet.species,
                  breed: meta?.breed,
                  birthDate: meta?.birthDate,
                  image,
                  updatedAt: new Date().toISOString()
                };
                const cid = await uploadJSON(next, `pet-${pet.id}.json`);
                h.signing();
                return updatePetMetadata(provider, pet.id, cid, { onSubmitted: h.submitted });
              },
              () => 'Foto atualizada!'
            );
            if (ok) {
              setPhoto(null);
              onDone();
            }
          }}
        >
          Salvar nova foto
        </button>
      </div>
    </div>
  );
}
