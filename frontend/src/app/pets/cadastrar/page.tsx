'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { WalletGate } from '@/components/WalletGate';
import { friendlyError, registerPet } from '@/lib/contract/petpass';
import { useWallet } from '@/lib/wallet/WalletProvider';
import { shortHash } from '@/lib/format';

type Status =
  | { kind: 'idle' }
  | { kind: 'signing' }
  | { kind: 'pending'; txHash: string }
  | { kind: 'success'; txHash: string; petId: bigint }
  | { kind: 'error'; message: string };

export default function RegisterPetPage() {
  return (
    <>
      <Link href="/pets" className="muted">
        ← Voltar para Meus pets
      </Link>
      <div>
        <h1>Cadastrar pet</h1>
        <p className="muted">Ao confirmar, um NFT PetRecord é emitido para a sua carteira.</p>
      </div>
      <WalletGate>
        <RegisterPetForm />
      </WalletGate>
    </>
  );
}

function RegisterPetForm() {
  const { provider } = useWallet();
  const router = useRouter();
  const [name, setName] = useState('');
  const [species, setSpecies] = useState('');
  const [metadataCID, setMetadataCID] = useState('');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  const busy = status.kind === 'signing' || status.kind === 'pending';

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!provider) return;
    if (!metadataCID.trim()) {
      setStatus({ kind: 'error', message: 'Informe o CID dos metadados.' });
      return;
    }
    setStatus({ kind: 'signing' });
    try {
      const { petId, txHash } = await registerPet(
        provider,
        { name: name.trim(), species: species.trim(), metadataCID: metadataCID.trim() },
        (hash) => setStatus({ kind: 'pending', txHash: hash })
      );
      setStatus({ kind: 'success', txHash, petId });
      router.push(`/pets/${petId}`);
    } catch (err) {
      setStatus({ kind: 'error', message: friendlyError(err) });
    }
  }

  return (
    <form className="card form" onSubmit={onSubmit}>
      <label className="field">
        Nome
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Thor" required />
      </label>
      <label className="field">
        Espécie
        <input value={species} onChange={(e) => setSpecies(e.target.value)} placeholder="Ex.: Cachorro" required />
      </label>
      <label className="field">
        CID dos metadados (IPFS)
        <input
          value={metadataCID}
          onChange={(e) => setMetadataCID(e.target.value)}
          placeholder="Ex.: bafybeigd…"
          className="mono"
        />
        {/* TODO(PET-018): substituir por upload da foto/documentos no IPFS que devolve o CID */}
        <span className="hint">Por enquanto o CID é digitado à mão. O upload para o IPFS entra no PET-018.</span>
      </label>

      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <Link className="button secondary" href="/pets">
          Cancelar
        </Link>
        <button className="button" type="submit" disabled={busy}>
          {busy ? 'Aguardando…' : 'Cadastrar e emitir NFT'}
        </button>
      </div>

      {status.kind === 'signing' && <p className="status pending">Confirme a transação na sua carteira…</p>}
      {status.kind === 'pending' && (
        <p className="status pending">
          Transação enviada, aguardando confirmação · <span className="mono">{shortHash(status.txHash)}</span>
        </p>
      )}
      {status.kind === 'success' && (
        <p className="status success">Pet cadastrado! NFT #{status.petId.toString()} emitido.</p>
      )}
      {status.kind === 'error' && <p className="status error">{status.message}</p>}
    </form>
  );
}
