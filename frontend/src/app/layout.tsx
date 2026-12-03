import type { Metadata } from 'next';
import { Navbar } from '@/components/Navbar';
import { WalletProvider } from '@/lib/wallet/WalletProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'PetPass',
  description: 'Carteira digital de vacinação para pets com registro verificável em Ethereum'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <WalletProvider>
          <Navbar />
          <main className="container">{children}</main>
        </WalletProvider>
      </body>
    </html>
  );
}
