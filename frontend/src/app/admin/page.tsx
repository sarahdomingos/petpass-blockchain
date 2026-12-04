'use client';

import { useCallback, useEffect, useState } from 'react';
import { isAddress } from 'ethers';
import { LoaderCircle, ShieldAlert, ShieldCheck, Stethoscope, UserMinus } from 'lucide-react';
import { WalletGate } from '@/components/WalletGate';
import { IconTile } from '@/components/ui/IconTile';
import { TxStatusBox } from '@/components/ui/TxStatusBox';
import { fetchOwner, fetchVeterinarians, friendlyError, setVeterinarian } from '@/lib/contract/petpass';
import { useWallet } from '@/lib/wallet/WalletProvider';
import { useTx } from '@/lib/useTx';
import { shortAddress } from '@/lib/format';

/** Administração: o dono do contrato autoriza e revoga veterinários. */
export default function AdminPage() {
  return (
    <main className="page">
      <div>
        <h1>Administração</h1>
        <p className="muted">Autorize ou revogue as carteiras que podem registrar vacinas.</p>
      </div>
      <WalletGate>
        <Admin />
      </WalletGate>
    </main>
  );
}

function Admin() {
  const { account, provider } = useWallet();
  const [owner, setOwner] = useState<string | null>(null);
  const [vets, setVets] = useState<{ address: string; authorized: boolean }[] | null>(null);
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { status, run, busy } = useTx();

  const loadVets = useCallback(() => {
    fetchVeterinarians().then(setVets).catch(() => setVets([]));
  }, []);

  useEffect(() => {
    fetchOwner()
      .then(setOwner)
      .catch((e) => setError(friendlyError(e)));
    loadVets();
  }, [loadVets]);

  if (error) return <p className="tx-status tone-error">{error}</p>;
  if (!owner) {
    return (
      <p className="row muted">
        <LoaderCircle className="spin" size={20} /> Carregando…
      </p>
    );
  }
  if (owner.toLowerCase() !== account?.toLowerCase()) {
    return (
      <div className="card tone-yellow-soft" style={{ maxWidth: 760 }}>
        <IconTile icon={ShieldAlert} tone="white" />
        <h2>Área do administrador</h2>
        <p>
          Só a carteira dona do contrato (<span className="mono">{shortAddress(owner)}</span>) pode autorizar veterinários.
        </p>
      </div>
    );
  }

  async function change(target: string, authorize: boolean) {
    if (!provider) return;
    const ok = await run(
      async (h) => {
        h.signing();
        return setVeterinarian(provider, target, authorize, { onSubmitted: h.submitted });
      },
      () => (authorize ? `Veterinário ${shortAddress(target)} autorizado.` : `Autorização de ${shortAddress(target)} revogada.`)
    );
    if (ok) {
      setAddress('');
      loadVets();
    }
  }

  return (
    <div className="two-col">
      <form
        className="card form tone-white"
        onSubmit={(e) => {
          e.preventDefault();
          if (!isAddress(address.trim())) {
            run(async () => {
              throw new Error('Endereço inválido. Cole o endereço completo da carteira (0x…).');
            }, () => '');
            return;
          }
          change(address.trim(), true);
        }}
      >
        <h2>Autorizar veterinário</h2>
        <label className="field">
          Endereço da carteira do veterinário
          <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="0x…" className="mono" />
        </label>
        <TxStatusBox status={status} />
        <div className="actions">
          <button className="btn dark" type="submit" disabled={busy}>
            <ShieldCheck size={18} /> Autorizar
          </button>
        </div>
      </form>

      <aside className="card compact tone-white">
        <h3>Veterinários</h3>
        {vets === null && <p className="muted">Carregando…</p>}
        {vets?.length === 0 && <p className="muted">Nenhum veterinário autorizado ainda.</p>}
        {vets?.map((v) => (
          <div className="row" key={v.address}>
            <IconTile icon={Stethoscope} size={40} tone={v.authorized ? 'lime-soft' : 'sand'} />
            <span className="grow mono small">{shortAddress(v.address, 6)}</span>
            {v.authorized ? (
              <button className="btn light small" disabled={busy} onClick={() => change(v.address, false)}>
                <UserMinus size={16} /> Revogar
              </button>
            ) : (
              <button className="btn light small" disabled={busy} onClick={() => change(v.address, true)}>
                Reautorizar
              </button>
            )}
          </div>
        ))}
      </aside>
    </div>
  );
}
