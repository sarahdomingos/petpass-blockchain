'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { WalletGate } from '@/components/WalletGate';
import { fetchPetsByOwner, friendlyError, type Pet } from '@/lib/contract/petpass';
import { useWallet } from '@/lib/wallet/WalletProvider';
import { formatDate } from '@/lib/format';

export default function MyPetsPage() {
  return (
    <>
      <div className="row">
        <div>
          <h1>Meus pets</h1>
          <p className="muted">Pets vinculados à carteira conectada.</p>
        </div>
        <Link className="button" href="/pets/cadastrar">
          + Cadastrar pet
        </Link>
      </div>
      <WalletGate>
        <PetList />
      </WalletGate>
    </>
  );
}

function PetList() {
  const { account } = useWallet();
  const [pets, setPets] = useState<Pet[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!account) return;
    let cancelled = false;
    setPets(null);
    setError(null);
    fetchPetsByOwner(account)
      .then((p) => !cancelled && setPets(p))
      .catch((e) => !cancelled && setError(friendlyError(e)));
    return () => {
      cancelled = true;
    };
  }, [account]);

  if (error) return <p className="error">{error}</p>;
  if (!pets) return <p className="muted">Carregando pets…</p>;
  if (pets.length === 0) {
    return (
      <div className="notice">
        <p>Nenhum pet registrado nesta carteira ainda.</p>
        <Link className="button" href="/pets/cadastrar">
          Cadastrar o primeiro pet
        </Link>
      </div>
    );
  }

  return (
    <div className="grid">
      {pets.map((pet) => (
        <Link key={pet.id.toString()} href={`/pets/${pet.id}`} className="card" style={{ textDecoration: 'none' }}>
          <h3>{pet.name || 'Sem nome'}</h3>
          <p className="muted">{pet.species}</p>
          <p className="mono muted">NFT #{pet.id.toString()}</p>
          <p className="hint">Cadastrado em {formatDate(pet.createdAt)}</p>
        </Link>
      ))}
    </div>
  );
}
