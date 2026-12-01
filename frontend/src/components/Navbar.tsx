import Link from 'next/link';
import { ConnectButton } from './ConnectButton';

export function Navbar() {
  return (
    <header className="navbar">
      <Link href="/" className="logo">
        PetPass
      </Link>
      <nav className="nav-links">
        <Link href="/pets">Meus pets</Link>
        <Link href="/veterinario">Veterinário</Link>
        <Link href="/verificar">Verificar registro</Link>
      </nav>
      <ConnectButton />
    </header>
  );
}
