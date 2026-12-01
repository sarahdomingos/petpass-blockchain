import type { Eip1193Provider } from 'ethers';

type EthereumEvent = 'accountsChanged' | 'chainChanged' | 'disconnect';

declare global {
  interface Window {
    ethereum?: Eip1193Provider & {
      isMetaMask?: boolean;
      on?: (event: EthereumEvent, handler: (...args: any[]) => void) => void;
      removeListener?: (event: EthereumEvent, handler: (...args: any[]) => void) => void;
    };
  }
}

export {};
