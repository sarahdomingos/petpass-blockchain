'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { fetchPet, fetchVaccinations, friendlyError, type Pet, type Vaccination } from '@/lib/contract/petpass';
import { useWallet } from '@/lib/wallet/WalletProvider';
import { ipfsUrl } from '@/lib/config';
import { formatDate, shortAddress, shortHash } from '@/lib/format';

// Página pública: a leitura usa o RPC configurado, sem precisar de carteira.
export default function PetDetailsPage() {
  const params = useParams<{ id: string }>();
  const { account } = useWallet();
  const [pet, setPet] = useState<Pet | null>(null);
  const [vaccinations, setVaccinations] = useState<Vaccination[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const petId = /^\d+$/.test(params.id) ? BigInt(params.id) : null;

  useEffect(() => {
    if (petId === null) {
      setError('ID de pet inválido.');
      return;
    }
    let cancelled = false;
    Promise.all([fetchPet(petId), fetchVaccinations(petId)])
      .then(([p, v]) => {
        if (cancelled) return;
        setPet(p);
        setVaccinations(v);
      })
      .catch((e) => !cancelled && setError(friendlyError(e)));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const isTutor = !!(pet && account && pet.currentTutor.toLowerCase() === account.toLowerCase());

  return (
    <>
      <Link href="/pets" className="muted">
        ← Voltar para Meus pets
      </Link>

      {error && <p className="error">{error}</p>}
      {!error && !pet && <p className="muted">Carregando…</p>}

      {pet && (
        <section className="card stack">
          <div className="row">
            <div>
              <h1>{pet.name || 'Sem nome'}</h1>
              <p className="muted">{pet.species}</p>
            </div>
            <span className="mono">NFT #{pet.id.toString()}</span>
          </div>
          <p className="mono muted">
            Tutor atual: {pet.currentTutor} {isTutor && <strong>(você)</strong>}
          </p>
          <p className="muted">
            Cadastrado em {formatDate(pet.createdAt)} · Metadados:{' '}
            <a className="mono" href={ipfsUrl(pet.metadataCID)} target="_blank" rel="noreferrer">
              {shortHash(pet.metadataCID, 8)}
            </a>
          </p>
        </section>
      )}

      {vaccinations && (
        <section className="stack">
          <h2>Histórico vacinal</h2>
          {vaccinations.length === 0 ? (
            <p className="muted">Nenhuma vacina registrada ainda.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Vacina</th>
                  <th>Data</th>
                  <th>Veterinário</th>
                  <th>Comprovante (CID)</th>
                  <th>Hash do registro</th>
                </tr>
              </thead>
              <tbody>
                {vaccinations.map((v) => (
                  <tr key={v.id.toString()}>
                    <td>{v.vaccineName}</td>
                    <td>{formatDate(v.timestamp)}</td>
                    <td className="mono" title={v.veterinarian}>
                      {shortAddress(v.veterinarian)}
                    </td>
                    <td>
                      <a className="mono" href={ipfsUrl(v.metadataCID)} target="_blank" rel="noreferrer">
                        {shortHash(v.metadataCID, 8)}
                      </a>
                    </td>
                    <td className="mono" title={v.recordHash}>
                      {shortHash(v.recordHash)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </>
  );
}
