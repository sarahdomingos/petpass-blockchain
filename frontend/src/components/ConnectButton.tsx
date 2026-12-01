'use client';

import { useWallet } from '@/lib/wallet/WalletProvider';
import { networkName } from '@/lib/config';
import { shortAddress } from '@/lib/format';

export function ConnectButton() {
  const { hasWallet, account, chainId, isConnecting, connect } = useWallet();

  if (!hasWallet) {
    return (
      <a className="button secondary" href="https://metamask.io/download/" target="_blank" rel="noreferrer">
        Instalar MetaMask
      </a>
    );
  }

  if (!account) {
    return (
      <button className="button" onClick={connect} disabled={isConnecting}>
        {isConnecting ? 'Conectando…' : 'Conectar carteira'}
      </button>
    );
  }

  return (
    <span className="wallet-chip" title={account}>
      <span className="mono">{shortAddress(account)}</span>
      <span className="muted"> · {networkName(chainId)}</span>
    </span>
  );
}
