'use client';

import { BrowserProvider } from 'ethers';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { config } from '@/lib/config';

type WalletState = {
  /** false até a primeira checagem da carteira terminar (evita "piscar" a tela de login). */
  ready: boolean;
  hasWallet: boolean;
  account: string | null;
  chainId: number | null;
  isWrongNetwork: boolean;
  isConnecting: boolean;
  error: string | null;
  provider: BrowserProvider | null;
  connect: () => Promise<boolean>;
  disconnect: () => Promise<void>;
  switchNetwork: () => Promise<void>;
};

const WalletContext = createContext<WalletState | null>(null);

// A MetaMask não tem "logout" de verdade: guardamos que o usuário saiu
// para não reconectar sozinho na próxima visita.
const LOGGED_OUT_KEY = 'petpass:logged-out';

function readLoggedOut(): boolean {
  try {
    return localStorage.getItem(LOGGED_OUT_KEY) === '1';
  } catch {
    return false;
  }
}
function writeLoggedOut(value: boolean) {
  try {
    if (value) localStorage.setItem(LOGGED_OUT_KEY, '1');
    else localStorage.removeItem(LOGGED_OUT_KEY);
  } catch {
    // armazenamento indisponível: ignora
  }
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [hasWallet, setHasWallet] = useState(false);
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const provider = useMemo(
    () => (hasWallet && window.ethereum ? new BrowserProvider(window.ethereum) : null),
    // recria o provider quando a rede ou a conta mudam
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hasWallet, chainId, account]
  );

  useEffect(() => {
    const eth = window.ethereum;
    if (!eth) {
      setReady(true);
      return;
    }
    setHasWallet(true);

    Promise.all([eth.request({ method: 'eth_accounts' }), eth.request({ method: 'eth_chainId' })])
      .then(([accs, id]: [string[], string]) => {
        setChainId(Number(id));
        if (!readLoggedOut()) setAccount(accs[0] ?? null);
      })
      .finally(() => setReady(true));

    const onAccounts = (accs: string[]) => {
      if (!readLoggedOut()) setAccount(accs[0] ?? null);
    };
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
      return false;
    }
    setIsConnecting(true);
    setError(null);
    try {
      const accs: string[] = await eth.request({ method: 'eth_requestAccounts' });
      writeLoggedOut(false);
      setAccount(accs[0] ?? null);
      setChainId(Number(await eth.request({ method: 'eth_chainId' })));
      return !!accs[0];
    } catch (err: any) {
      setError(err?.code === 4001 ? 'Você recusou a conexão na carteira.' : 'Não foi possível conectar.');
      return false;
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    writeLoggedOut(true);
    setAccount(null);
    try {
      // revoga a permissão do site na MetaMask (nem toda carteira suporta)
      await window.ethereum?.request({ method: 'wallet_revokePermissions', params: [{ eth_accounts: {} }] });
    } catch {
      // sem suporte: o flag local já basta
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
    ready,
    hasWallet,
    account,
    chainId,
    isWrongNetwork: account !== null && chainId !== null && chainId !== config.chainId,
    isConnecting,
    error,
    provider,
    connect,
    disconnect,
    switchNetwork
  };

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletState {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet precisa estar dentro de <WalletProvider>.');
  return ctx;
}
