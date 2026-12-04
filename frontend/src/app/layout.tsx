import type { Metadata } from 'next';
import { JetBrains_Mono, Nunito } from 'next/font/google';
import { Navbar } from '@/components/Navbar';
import { WalletProvider } from '@/lib/wallet/WalletProvider';
import './globals.css';

const nunito = Nunito({ subsets: ['latin'], weight: ['400', '600', '700', '800', '900'], variable: '--font-nunito' });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['500'], variable: '--font-jetbrains' });

export const metadata: Metadata = {
  title: 'PetPass',
  description: 'Carteira digital de vacinação para pets com registro verificável em Ethereum'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${nunito.variable} ${mono.variable}`}>
      <body>
        <WalletProvider>
          <Navbar />
          {children}
        </WalletProvider>
      </body>
    </html>
  );
}
