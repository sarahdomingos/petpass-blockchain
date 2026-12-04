'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowRight, LoaderCircle, PawPrint, ShieldCheck, Stethoscope, Wallet } from 'lucide-react';
import { IconTile } from '@/components/ui/IconTile';
import { useWallet } from '@/lib/wallet/WalletProvider';
import { fetchOwner, friendlyError, isAuthorizedVeterinarian } from '@/lib/contract/petpass';
import { config, networkName } from '@/lib/config';
import { shortAddress } from '@/lib/format';

type Role = 'tutor' | 'vet' | 'admin';

/**
 * Login do PetPass. Em Web3 "entrar" = conectar a carteira.
 * O perfil escolhido só decide para onde a pessoa vai; as permissões reais vêm do contrato.
 */
export default function LoginPage() {
  const router = useRouter();
  const { ready, hasWallet, account, chainId, isWrongNetwork, isConnecting, error, connect, switchNetwork } = useWallet();
  const [checking, setChecking] = useState<Role | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function enter(role: Role) {
    setMessage(null);
    if (!account) {
      const ok = await connect();
      if (!ok) return;
    }
    if (role === 'tutor') return router.push('/pets');
    setChecking(role);
    try {
      const addr = account ?? ((await window.ethereum?.request({ method: 'eth_accounts' })) as string[])[0];
      if (role === 'vet') {
        if (await isAuthorizedVeterinarian(addr)) return router.push('/veterinario');
        setMessage('Esta carteira ainda não é um veterinário autorizado. Peça ao administrador do contrato para autorizar o seu endereço.');
      } else {
        const owner = await fetchOwner();
        if (owner.toLowerCase() === addr.toLowerCase()) return router.push('/admin');
        setMessage('Esta carteira não é a administradora do contrato.');
      }
    } catch (err) {
      setMessage(friendlyError(err));
    } finally {
      setChecking(null);
    }
  }

  return (
    <main className="page">
      <div className="center-col">
        <span className="pill">
          <Wallet size={16} /> Login com carteira
        </span>
        <h1>Entrar no PetPass</h1>
        <p className="muted" style={{ fontSize: 18 }}>
          Não tem senha: sua carteira Ethereum é a sua conta. Escolha como você quer entrar.
        </p>
      </div>

      {!ready ? null : !hasWallet ? (
        <div className="notice card tone-yellow-soft" style={{ maxWidth: 760, margin: '0 auto' }}>
          <IconTile icon={Wallet} />
          <div className="grow">
            <h3>Instale a MetaMask</h3>
            <p className="muted">Você precisa de uma carteira no navegador para entrar.</p>
          </div>
          <a className="btn dark" href="https://metamask.io/download/" target="_blank" rel="noreferrer">
            Baixar MetaMask
          </a>
        </div>
      ) : (
        <>
          {account && (
            <div className="row wrap" style={{ justifyContent: 'center' }}>
              <span className="pill">
                <Wallet size={16} /> Conectada: <span className="mono">{shortAddress(account)}</span> · {networkName(chainId)}
              </span>
              {isWrongNetwork && (
                <button className="btn pink small" onClick={switchNetwork}>
                  Trocar para {networkName(config.chainId)}
                </button>
              )}
            </div>
          )}

          <div className="role-grid" style={{ maxWidth: 980, width: '100%', margin: '0 auto' }}>
            <button className="role-card tone-yellow" onClick={() => enter('tutor')} disabled={isConnecting || !!checking}>
              <IconTile icon={PawPrint} size={72} />
              <h2>Sou tutor</h2>
              <p>Cadastre seus pets, troque a foto e acompanhe o histórico de vacinas.</p>
              <span className="btn dark" style={{ justifySelf: 'start' }}>
                {isConnecting ? 'Conectando…' : 'Entrar como tutor'} <ArrowRight size={18} />
              </span>
            </button>
            <button className="role-card tone-cyan" onClick={() => enter('vet')} disabled={isConnecting || !!checking}>
              <IconTile icon={Stethoscope} size={72} />
              <h2>Sou veterinário</h2>
              <p>Registre vacinas com comprovante. Precisa ser uma carteira autorizada.</p>
              <span className="btn dark" style={{ justifySelf: 'start' }}>
                {checking === 'vet' ? <LoaderCircle className="spin" size={18} /> : null}
                Entrar como veterinário <ArrowRight size={18} />
              </span>
            </button>
          </div>

          {(message || error) && (
            <p className="tx-status tone-error" style={{ maxWidth: 980, width: '100%', margin: '0 auto' }}>
              {message ?? error}
            </p>
          )}

          <div className="row wrap" style={{ justifyContent: 'center' }}>
            <button className="btn light small" onClick={() => enter('admin')} disabled={!!checking}>
              <ShieldCheck size={16} /> Sou o administrador do contrato
            </button>
            <Link className="btn light small" href="/verificar">
              Só quero verificar um registro
            </Link>
          </div>
        </>
      )}
    </main>
  );
}
