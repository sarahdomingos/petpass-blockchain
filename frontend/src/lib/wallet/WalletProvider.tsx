'use client';

import { BrowserProvider } from 'ethers';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { config } from '@/lib/config';

type WalletState = {
  hasWallet: boolean;
  account: string | null;
  chainId: number | null;
  isWrongNetwork: boolean;
  isConnecting: boolean;
  error: string | null;
  provider: BrowserProvider | null;
  connect: () => Promise<void>;
  switchNetwork: () => Promise<void>;
};

const WalletContext = createContext<WalletState | null>(null);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [hasWallet, setHasWallet] = useState(false);
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const provider = useMemo(
    () => (hasWallet && window.ethereum ? new BrowserProvider(window.ethereum) : null),
    // recria o provider quando a rede muda, para não ficar com cache de chainId antigo
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hasWallet, chainId]
  );

  // Detecta a carteira e restaura a conexão se o usuário já autorizou o site antes.
  useEffect(() => {
    const eth = window.ethereum;
    if (!eth) return;
    setHasWallet(true);

    eth.request({ method: 'eth_accounts' }).then((accs: string[]) => setAccount(accs[0] ?? null));
    eth.request({ method: 'eth_chainId' }).then((id: string) => setChainId(Number(id)));

    const onAccounts = (accs: string[]) => setAccount(accs[0] ?? null);
    const onChain = (id: string) => setChainId(Number(id));
    eth.on?.('accountsChanged', onAccounts);
    eth.on?.('chainChanged', onChain);
    return () => {
      eth.removeListener?.('accountsChanged', onAccounts);
      eth.removeListener?.('chainChanged', onChain);
    };
  }, []);

  const connect = useCallback(async () => {
    const eth = window.ethereum;
    if (!eth) {
      setError('Nenhuma carteira encontrada. Instale a MetaMask.');
      return;
    }
    setIsConnecting(true);
    setError(null);
    try {
      const accs: string[] = await eth.request({ method: 'eth_requestAccounts' });
      setAccount(accs[0] ?? null);
      setChainId(Number(await eth.request({ method: 'eth_chainId' })));
    } catch (err: any) {
      setError(err?.code === 4001 ? 'Conexão recusada na carteira.' : 'Não foi possível conectar.');
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const switchNetwork = useCallback(async () => {
    const eth = window.ethereum;
    if (!eth) return;
    try {
      await eth.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x' + config.chainId.toString(16) }]
      });
    } catch {
      setError('Não foi possível trocar de rede. Troque manualmente na carteira.');
    }
  }, []);

  const value: WalletState = {
    hasWallet,
    account,
    chainId,
    isWrongNetwork: account !== null && chainId !== null && chainId !== config.chainId,
    isConnecting,
    error,
    provider,
    connect,
    switchNetwork
  };

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletState {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet precisa estar dentro de <WalletProvider>.');
  return ctx;
}
