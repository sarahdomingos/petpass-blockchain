'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { ArrowRight, Check, ExternalLink, FileSearch, LoaderCircle, Search, ShieldCheck, X } from 'lucide-react';
import { PetAvatar } from '@/components/PetAvatar';
import { VaccineCard } from '@/components/VaccineCard';
import { FileDrop } from '@/components/ui/FileDrop';
import {
  fetchPet,
  fetchVaccinations,
  findVaccinationByHash,
  friendlyError,
  isAuthorizedVeterinarian,
  isRecordHashValid,
  type Pet,
  type Vaccination
} from '@/lib/contract/petpass';
import { hashFile, type VaccinationMetadata } from '@/lib/ipfs';
import { loadJSON, usePetMetadata } from '@/lib/usePetData';
import { ipfsUrl } from '@/lib/config';
import { formatDay, shortAddress, shortHash } from '@/lib/format';

export default function VerifyPage() {
  return (
    <main className="page">
      <Suspense fallback={null}>
        <Verify />
      </Suspense>
    </main>
  );
}

type Result =
  | { kind: 'pet'; pet: Pet; vaccinations: Vaccination[] }
  | { kind: 'hash'; hash: string; vaccination: Vaccination | null; pet: Pet | null; vetAuthorized: boolean; meta: VaccinationMetadata | null };

const HASH_RE = /^0x[0-9a-fA-F]{64}$/;

function Verify() {
  const router = useRouter();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get('pet') ?? params.get('hash') ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const runSearch = useCallback(async (raw: string) => {
    const q = raw.trim();
    setError(null);
    setResult(null);
    if (!q) return;
    setLoading(true);
    try {
      if (/^\d+$/.test(q)) {
        const id = BigInt(q);
        const [pet, vaccinations] = await Promise.all([fetchPet(id), fetchVaccinations(id)]);
        setResult({ kind: 'pet', pet, vaccinations });
      } else if (HASH_RE.test(q)) {
        const vaccination = await findVaccinationByHash(q);
        const pet = vaccination ? await fetchPet(vaccination.petId) : null;
        const vetAuthorized = vaccination ? await isAuthorizedVeterinarian(vaccination.veterinarian) : false;
        const meta = vaccination ? await loadJSON<VaccinationMetadata>(vaccination.metadataCID) : null;
        setResult({ kind: 'hash', hash: q, vaccination, pet, vetAuthorized, meta });
      } else {
        setError('Digite o número do pet (ex.: 12) ou um hash completo (0x seguido de 64 caracteres).');
      }
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = params.get('pet') ?? params.get('hash');
    if (initial) runSearch(initial);
  }, [params, runSearch]);

  return (
    <div className="center-col">
      <span className="pill">
        <ShieldCheck size={16} /> Não precisa de carteira
      </span>
      <h1>Confira um registro de vacinação</h1>
      <p className="muted" style={{ fontSize: 18 }}>
        Digite o ID do pet ou cole o hash de um comprovante para ver se ele existe na blockchain e não foi alterado.
      </p>
      <form
        className="search"
        style={{ width: '100%' }}
        onSubmit={(e) => {
          e.preventDefault();
          const q = query.trim();
          router.replace(q ? `/verificar?${/^\d+$/.test(q) ? 'pet' : 'hash'}=${encodeURIComponent(q)}` : '/verificar');
          runSearch(q);
        }}
      >
        <Search size={22} className="muted" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="12  ou  0x3e1d…b8a0" aria-label="ID do pet ou hash" />
        <button className="btn dark" type="submit" disabled={loading}>
          {loading ? <LoaderCircle className="spin" size={18} /> : null} Verificar
        </button>
      </form>

      {error && (
        <p className="tx-status tone-error" style={{ width: '100%' }}>
          {error}
        </p>
      )}
      {result?.kind === 'hash' && <HashResult r={result} />}
      {result?.kind === 'pet' && <PetResult pet={result.pet} vaccinations={result.vaccinations} />}
    </div>
  );
}

function HashResult({ r }: { r: Extract<Result, { kind: 'hash' }> }) {
  if (!r.vaccination || !r.pet) {
    return (
      <div className="result" style={{ textAlign: 'left' }}>
        <div className="result-head tone-error">
          <span className="round-btn light lg">
            <X size={26} />
          </span>
          <div>
            <h3>Nenhum registro com esse hash</h3>
            <p className="small bold">O comprovante pode ter sido alterado ou nunca foi registrado no PetPass.</p>
          </div>
        </div>
        <div className="result-body">
          <div className="kv">
            <span>Hash pesquisado</span>
            <span className="mono break">{shortHash(r.hash, 10)}</span>
          </div>
        </div>
      </div>
    );
  }
  const v = r.vaccination;
  return (
    <div className="result" style={{ textAlign: 'left' }}>
      <div className="result-head tone-lime">
        <span className="round-btn light lg">
          <Check size={26} />
        </span>
        <div>
          <h3>Registro válido</h3>
          <p className="small bold">O hash informado confere com o registrado on-chain.</p>
        </div>
      </div>
      <div className="result-body">
        <div className="kv">
          <span>Pet</span>
          <span>
            {r.pet.name} · NFT #{r.pet.id.toString()}
          </span>
        </div>
        <div className="kv">
          <span>Vacina</span>
          <span>
            {v.vaccineName}
            {r.meta?.appliedAt ? ` · aplicada em ${formatDay(r.meta.appliedAt)}` : ''}
          </span>
        </div>
        <div className="kv">
          <span>Veterinário</span>
          <span>
            <span className="mono">{shortAddress(v.veterinarian)}</span> {r.vetAuthorized ? '(autorizado)' : '(autorização revogada)'}
          </span>
        </div>
        <div className="kv">
          <span>Registrado em</span>
          <span>{formatDay(v.timestamp)}</span>
        </div>
        <div className="kv">
          <span>Hash</span>
          <span className="mono">{shortHash(v.recordHash, 8)}</span>
        </div>
        {r.meta?.proof && (
          <div className="kv">
            <span>Comprovante</span>
            <a className="mono" href={ipfsUrl(r.meta.proof)} target="_blank" rel="noreferrer">
              abrir <ExternalLink size={14} />
            </a>
          </div>
        )}
      </div>
      <div className="result-foot">
        <Link href={`/pets/${r.pet.id}`} className="row gap-6">
          Ver histórico completo do {r.pet.name} <ArrowRight size={18} />
        </Link>
      </div>
    </div>
  );
}

function PetResult({ pet, vaccinations }: { pet: Pet; vaccinations: Vaccination[] }) {
  const meta = usePetMetadata(pet.metadataCID);
  return (
    <div className="stack" style={{ width: '100%', textAlign: 'left' }}>
      <div className="card compact tone-white">
        <div className="row gap-16">
          <PetAvatar image={meta?.image} size={72} tone="yellow" alt={`Foto de ${pet.name}`} />
          <div className="grow">
            <h3>{pet.name}</h3>
            <p className="muted small">
              {[pet.species, meta?.breed].filter(Boolean).join(' · ')} · NFT #{pet.id.toString()} · Tutor {shortAddress(pet.currentTutor)}
            </p>
          </div>
          <span className="pill tone-lime-soft">
            {vaccinations.length} {vaccinations.length === 1 ? 'vacina' : 'vacinas'}
          </span>
        </div>
      </div>
      {vaccinations.length === 0 && <p className="muted">Este pet ainda não tem vacinas registradas.</p>}
      {vaccinations.map((v, i) => (
        <VaccineCard key={v.id.toString()} vaccination={v} index={i}>
          <ProofCheck vaccination={v} />
        </VaccineCard>
      ))}
    </div>
  );
}

/** Confere se um arquivo de comprovante é exatamente o que foi registrado (isRecordHashValid). */
function ProofCheck({ vaccination }: { vaccination: Vaccination }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle');

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    setState('checking');
    hashFile(file)
      .then((h) => isRecordHashValid(vaccination.id, h))
      .then((ok) => !cancelled && setState(ok ? 'valid' : 'invalid'))
      .catch(() => !cancelled && setState('invalid'));
    return () => {
      cancelled = true;
    };
  }, [file, vaccination.id]);

  if (!open) {
    return (
      <button className="btn light small" style={{ justifySelf: 'start' }} onClick={() => setOpen(true)}>
        <FileSearch size={16} /> Conferir um comprovante
      </button>
    );
  }
  return (
    <div className="stack">
      <FileDrop file={file} onChange={setFile} accept="application/pdf,image/*" title="Solte aqui o arquivo do comprovante" hint="Calculamos o hash no seu navegador e comparamos com o on-chain" tone="cyan" />
      {state === 'checking' && <p className="tx-status tone-sand">Conferindo…</p>}
      {state === 'valid' && <p className="tx-status tone-lime">O arquivo é idêntico ao comprovante registrado.</p>}
      {state === 'invalid' && <p className="tx-status tone-error">Este arquivo não corresponde ao comprovante registrado.</p>}
    </div>
  );
}
