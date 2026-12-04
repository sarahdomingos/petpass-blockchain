'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, PawPrint, Wallet } from 'lucide-react';
import { useWallet } from '@/lib/wallet/WalletProvider';
import { networkName } from '@/lib/config';
import { shortAddress } from '@/lib/format';

const links = [
  { href: '/pets', label: 'Meus pets' },
  { href: '/veterinario', label: 'Veterinário' },
  { href: '/verificar', label: 'Verificar' }
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { ready, account, chainId, disconnect } = useWallet();

  return (
    <header className="navbar">
      <Link href="/" className="logo">
        <span className="logo-mark">
          <PawPrint size={22} />
        </span>
        PetPass
      </Link>

      <nav className="nav-links" aria-label="Principal">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className={pathname?.startsWith(l.href) ? 'active' : ''}>
            {l.label}
          </Link>
        ))}
      </nav>

      <div className="nav-actions">
        {!ready ? null : account ? (
          <>
            <span className="wallet-chip" title={`${account} · ${networkName(chainId)}`}>
              <Wallet size={18} />
              <span className="mono">{shortAddress(account)}</span>
            </span>
            <button
              className="round-btn light"
              title="Sair"
              aria-label="Sair"
              onClick={async () => {
                await disconnect();
                router.push('/entrar');
              }}
            >
              <LogOut size={18} />
            </button>
          </>
        ) : (
          <Link href="/entrar" className="btn dark">
            Entrar
          </Link>
        )}
      </div>
    </header>
  );
}
