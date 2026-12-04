'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, Search, ShieldAlert, ShieldCheck, Syringe } from 'lucide-react';
import { WalletGate } from '@/components/WalletGate';
import { PetAvatar } from '@/components/PetAvatar';
import { FileDrop } from '@/components/ui/FileDrop';
import { IconTile } from '@/components/ui/IconTile';
import { TxStatusBox } from '@/components/ui/TxStatusBox';
import {
  addVaccination,
  fetchPet,
  fetchVaccinations,
  fetchVaccinationsByVet,
  friendlyError,
  isAuthorizedVeterinarian,
  type Pet,
  type Vaccination
} from '@/lib/contract/petpass';
import { hashFile, toIpfsUri, uploadFile, uploadJSON, type VaccinationMetadata } from '@/lib/ipfs';
import { tones, usePetMetadata } from '@/lib/usePetData';
import { useWallet } from '@/lib/wallet/WalletProvider';
import { useTx } from '@/lib/useTx';
import { formatDay, shortAddress, todayISO } from '@/lib/format';

export default function VeterinarianPage() {
  return (
    <main className="page">
      <WalletGate>
        <VetArea />
      </WalletGate>
    </main>
  );
}

function VetArea() {
  const { account } = useWallet();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [records, setRecords] = useState<Vaccination[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadRecords = useCallback(() => {
    if (!account) return;
    fetchVaccinationsByVet(account).then(setRecords).catch(() => setRecords([]));
  }, [account]);

  useEffect(() => {
    if (!account) return;
    setAuthorized(null);
    isAuthorizedVeterinarian(account)
      .then(setAuthorized)
      .catch((e) => setError(friendlyError(e)));
    loadRecords();
  }, [account, loadRecords]);

  if (error) return <p className="tx-status tone-error">{error}</p>;
  if (authorized === null) {
    return (
      <p className="row muted">
        <LoaderCircle className="spin" size={20} /> Verificando autorização…
      </p>
    );
  }
  if (!authorized) {
    return (
      <div className="card tone-yellow-soft" style={{ maxWidth: 760 }}>
        <IconTile icon={ShieldAlert} tone="white" />
        <h2>Carteira não autorizada</h2>
        <p>
          O endereço <span className="mono">{account}</span> não está autorizado a registrar vacinas. Só o administrador do contrato pode
          autorizar veterinários.
        </p>
        <Link className="btn dark" href="/entrar" style={{ justifySelf: 'start' }}>
          Voltar para o login
        </Link>
      </div>
    );
  }

  return (
    <>
      <span className="pill tone-lime-soft" style={{ justifySelf: 'start', padding: '10px 20px 10px 10px' }}>
        <IconTile icon={ShieldCheck} tone="lime" size={36} /> Carteira autorizada como veterinário · {shortAddress(account ?? '')}
      </span>
      <div>
        <h1>Registrar vacina</h1>
        <p className="muted">Busque o pet pelo ID do NFT, preencha a vacina, anexe o comprovante e assine a transação.</p>
      </div>
      <div className="two-col">
        <VaccinationForm onRegistered={loadRecords} />
        <aside className="card compact tone-white">
          <h3>Seus registros</h3>
          {records === null && <p className="muted">Carregando…</p>}
          {records?.length === 0 && <p className="muted">Você ainda não registrou vacinas.</p>}
          {records?.slice(0, 8).map((r, i) => (
            <Link key={r.id.toString()} href={`/pets/${r.petId}`} className="row">
              <IconTile icon={Syringe} size={40} tone={`${tones[i % tones.length]}-soft` as 'pink-soft'} />
              <span className="grow bold">
                Pet #{r.petId.toString()} · {r.vaccineName}
              </span>
              <span className="muted small">{formatDay(r.timestamp).slice(0, 6)}</span>
            </Link>
          ))}
        </aside>
      </div>
    </>
  );
}

function VaccinationForm({ onRegistered }: { onRegistered: () => void }) {
  const { provider } = useWallet();
  const { status, run, busy, reset } = useTx();
  const [query, setQuery] = useState('');
  const [pet, setPet] = useState<Pet | null>(null);
  const [petCount, setPetCount] = useState(0);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [form, setForm] = useState({ vaccine: '', lot: '', appliedAt: todayISO(), nextDose: '' });
  const [proof, setProof] = useState<File | null>(null);
  const meta = usePetMetadata(pet?.metadataCID);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setSearchError(null);
    setPet(null);
    reset();
    if (!/^\d+$/.test(query.trim())) {
      setSearchError('Digite o número do NFT do pet (ex.: 12).');
      return;
    }
    setSearching(true);
    try {
      const id = BigInt(query.trim());
      const [p, v] = await Promise.all([fetchPet(id), fetchVaccinations(id)]);
      setPet(p);
      setPetCount(v.length);
    } catch (err) {
      setSearchError(friendlyError(err));
    } finally {
      setSearching(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!provider || !pet) return;
    if (!proof) {
      run(async () => {
        throw new Error('Anexe o comprovante da vacina.');
      }, () => '');
      return;
    }
    const ok = await run(
      async (h) => {
        h.step('Calculando o hash do comprovante…');
        const recordHash = await hashFile(proof);
        h.step('Enviando o comprovante para o IPFS…');
        const proofCid = await uploadFile(proof);
        h.step('Enviando os dados da vacina para o IPFS…');
        const meta: VaccinationMetadata = {
          vaccine: form.vaccine.trim(),
          lot: form.lot.trim() || undefined,
          appliedAt: form.appliedAt || undefined,
          nextDose: form.nextDose || undefined,
          proof: toIpfsUri(proofCid),
          proofName: proof.name,
          proofHash: recordHash
        };
        const metadataCID = await uploadJSON(meta, `vacina-pet-${pet.id}.json`);
        h.signing();
        return addVaccination(provider, { petId: pet.id, vaccineName: meta.vaccine, metadataCID, recordHash }, { onSubmitted: h.submitted });
      },
      (r) => `Vacina registrada! Registro #${r.vaccinationId} gravado on-chain.`
    );
    if (ok) {
      setForm({ vaccine: '', lot: '', appliedAt: todayISO(), nextDose: '' });
      setProof(null);
      setPetCount((n) => n + 1);
      onRegistered();
    }
  }

  return (
    <div className="card form tone-white">
      <form className="search sand" onSubmit={search}>
        <Search size={22} className="muted" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ID do NFT do pet — ex.: 12" inputMode="numeric" aria-label="ID do pet" />
        <button className="btn dark" type="submit" disabled={searching}>
          {searching ? 'Buscando…' : 'Buscar'}
        </button>
      </form>
      {searchError && <p className="tx-status tone-error">{searchError}</p>}

      {pet && (
        <>
          <div className="row gap-16 tone-yellow-soft" style={{ padding: '16px 20px', borderRadius: 'var(--radius)' }}>
            <PetAvatar image={meta?.image} size={56} alt={`Foto de ${pet.name}`} />
            <div className="grow">
              <h4>
                {pet.name} · NFT #{pet.id.toString()}
              </h4>
              <p className="muted small">
                {[pet.species, meta?.breed].filter(Boolean).join(' · ')} · {petCount} {petCount === 1 ? 'vacina' : 'vacinas'}
              </p>
            </div>
            <span className="pill small">Encontrado</span>
          </div>

          <form className="stack" onSubmit={submit}>
            <h2>Dados da vacina</h2>
            <div className="field-row">
              <label className="field">
                Vacina
                <input value={form.vaccine} onChange={set('vaccine')} placeholder="Ex.: V10 (Polivalente)" required maxLength={80} />
              </label>
              <label className="field">
                Lote
                <input value={form.lot} onChange={set('lot')} placeholder="Ex.: LT-2026-0981" maxLength={40} />
              </label>
            </div>
            <div className="field-row">
              <label className="field">
                Data de aplicação
                <input type="date" value={form.appliedAt} onChange={set('appliedAt')} max={todayISO()} required />
              </label>
              <label className="field">
                Próxima dose (opcional)
                <input type="date" value={form.nextDose} onChange={set('nextDose')} min={form.appliedAt} />
              </label>
            </div>
            <div className="field">
              Comprovante
              <FileDrop
                file={proof}
                onChange={setProof}
                accept="application/pdf,image/*"
                title="Anexe o comprovante (PDF ou foto)"
                hint="O arquivo vai pro IPFS e o hash dele fica gravado on-chain"
                tone="cyan"
              />
            </div>
            <TxStatusBox status={status} />
            <div className="actions">
              <button className="btn dark" type="submit" disabled={busy}>
                {busy ? 'Aguarde…' : 'Assinar e registrar vacina'}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
