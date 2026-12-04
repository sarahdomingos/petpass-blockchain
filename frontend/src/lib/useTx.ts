'use client';

import { useCallback, useState } from 'react';
import { friendlyError } from '@/lib/contract/petpass';

/** Estados de uma operação com IPFS + transação (PET-022). */
export type TxStatus =
  | { kind: 'idle' }
  | { kind: 'working'; message: string }
  | { kind: 'signing' }
  | { kind: 'pending'; txHash: string }
  | { kind: 'success'; message: string; txHash?: string }
  | { kind: 'error'; message: string };

export type TxHelpers = {
  step: (message: string) => void;
  signing: () => void;
  submitted: (txHash: string) => void;
};

export function useTx() {
  const [status, setStatus] = useState<TxStatus>({ kind: 'idle' });

  const run = useCallback(async <T,>(fn: (h: TxHelpers) => Promise<T>, successMessage: (r: T) => string) => {
    setStatus({ kind: 'working', message: 'Preparando…' });
    try {
      const result = await fn({
        step: (message) => setStatus({ kind: 'working', message }),
        signing: () => setStatus({ kind: 'signing' }),
        submitted: (txHash) => setStatus({ kind: 'pending', txHash })
      });
      const txHash = (result as { txHash?: string } | undefined)?.txHash;
      setStatus({ kind: 'success', message: successMessage(result), txHash });
      return result;
    } catch (err) {
      setStatus({ kind: 'error', message: friendlyError(err) });
      return null;
    }
  }, []);

  const reset = useCallback(() => setStatus({ kind: 'idle' }), []);
  const busy = status.kind === 'working' || status.kind === 'signing' || status.kind === 'pending';
  return { status, run, reset, busy };
}
