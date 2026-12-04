import { CircleAlert, CircleCheck, Clock, ExternalLink, LoaderCircle, Wallet } from 'lucide-react';
import type { TxStatus } from '@/lib/useTx';
import { explorerTxUrl } from '@/lib/config';
import { shortHash } from '@/lib/format';

/** Feedback padrão de operações: carregando, assinar na carteira, pendente, sucesso, erro (PET-022). */
export function TxStatusBox({ status }: { status: TxStatus }) {
  if (status.kind === 'idle') return null;

  const txLink = (hash?: string) => {
    if (!hash) return null;
    const url = explorerTxUrl(hash);
    return url ? (
      <a className="mono tx-link" href={url} target="_blank" rel="noreferrer">
        tx {shortHash(hash)} <ExternalLink size={14} />
      </a>
    ) : (
      <span className="mono tx-link">tx {shortHash(hash)}</span>
    );
  };

  switch (status.kind) {
    case 'working':
      return (
        <div className="tx-status tone-sand" role="status">
          <LoaderCircle className="spin" size={22} />
          <span>{status.message}</span>
        </div>
      );
    case 'signing':
      return (
        <div className="tx-status tone-yellow-soft" role="status">
          <Wallet size={22} />
          <span>Confirme a transação na sua carteira…</span>
        </div>
      );
    case 'pending':
      return (
        <div className="tx-status tone-cyan-soft" role="status">
          <Clock size={22} />
          <span>Transação enviada, aguardando confirmação na rede.</span>
          {txLink(status.txHash)}
        </div>
      );
    case 'success':
      return (
        <div className="tx-status tone-lime" role="status">
          <CircleCheck size={22} />
          <span>{status.message}</span>
          {txLink(status.txHash)}
        </div>
      );
    case 'error':
      return (
        <div className="tx-status tone-error" role="alert">
          <CircleAlert size={22} />
          <span>{status.message}</span>
        </div>
      );
  }
}
