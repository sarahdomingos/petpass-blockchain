'use client';

import { useWallet } from '@/lib/wallet/WalletProvider';
import { config, networkName } from '@/lib/config';

/** Só mostra o conteúdo quando há carteira conectada na rede certa. */
export function WalletGate({ children }: { children: React.ReactNode }) {
  const { hasWallet, account, isWrongNetwork, isConnecting, error, connect, switchNetwork } = useWallet();

  if (!hasWallet) {
    return (
      <div className="notice">
        <p>Para continuar você precisa de uma carteira Ethereum, como a MetaMask.</p>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="notice">
        <p>Conecte sua carteira para continuar.</p>
        <button className="button" onClick={connect} disabled={isConnecting}>
          {isConnecting ? 'Conectando…' : 'Conectar carteira'}
        </button>
        {error && <p className="error">{error}</p>}
      </div>
    );
  }

  if (isWrongNetwork) {
    return (
      <div className="notice warning">
        <p>Sua carteira está em outra rede. O PetPass usa {networkName(config.chainId)}.</p>
        <button className="button" onClick={switchNetwork}>
          Trocar para {networkName(config.chainId)}
        </button>
        {error && <p className="error">{error}</p>}
      </div>
    );
  }

  return <>{children}</>;
}
