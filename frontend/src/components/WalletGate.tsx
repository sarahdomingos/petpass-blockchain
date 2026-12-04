'use client';

import Link from 'next/link';
import { LoaderCircle, Wallet } from 'lucide-react';
import { useWallet } from '@/lib/wallet/WalletProvider';
import { config, networkName } from '@/lib/config';
import { IconTile } from './ui/IconTile';

/** Só mostra o conteúdo quando há carteira conectada na rede certa. */
export function WalletGate({ children }: { children: React.ReactNode }) {
  const { ready, hasWallet, account, isWrongNetwork, error, switchNetwork } = useWallet();

  if (!ready) {
    return (
      <div className="notice">
        <LoaderCircle className="spin" size={22} /> Verificando carteira…
      </div>
    );
  }

  if (!hasWallet || !account) {
    return (
      <div className="notice card tone-white">
        <IconTile icon={Wallet} tone="yellow" />
        <div className="grow">
          <h3>Entre com sua carteira</h3>
          <p className="muted">Para continuar, conecte sua carteira Ethereum (MetaMask).</p>
        </div>
        <Link href="/entrar" className="btn dark">
          Entrar
        </Link>
      </div>
    );
  }

  if (isWrongNetwork) {
    return (
      <div className="notice card tone-yellow-soft">
        <IconTile icon={Wallet} tone="white" />
        <div className="grow">
          <h3>Rede errada</h3>
          <p className="muted">Sua carteira está em outra rede. O PetPass usa {networkName(config.chainId)}.</p>
          {error && <p className="error">{error}</p>}
        </div>
        <button className="btn dark" onClick={switchNetwork}>
          Trocar para {networkName(config.chainId)}
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
