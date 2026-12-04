import Link from 'next/link';
import { Box, PawPrint, ShieldCheck, Syringe } from 'lucide-react';
import { IconTile } from '@/components/ui/IconTile';
import { config } from '@/lib/config';
import { shortAddress } from '@/lib/format';

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <span className="pill">
          <Box size={16} /> Web3 · Ethereum
        </span>
        <h1>A carteirinha de vacinação do seu pet, na blockchain.</h1>
        <p>
          Veterinários autorizados registram cada vacina. Você acompanha tudo pela sua carteira — e qualquer pessoa
          confere que o registro é verdadeiro.
        </p>
        <div className="row wrap" style={{ justifyContent: 'center' }}>
          <Link href="/entrar" className="btn dark">
            Conectar MetaMask
          </Link>
          <Link href="/verificar" className="btn light">
            Verificar um registro
          </Link>
        </div>
        <img
          src="/hero.svg"
          className="hero-art"
          alt="Tutora abraçando um cachorro e um gato ao lado de um veterinário que segura a carteirinha de vacinação"
          width={1100}
          height={420}
        />
      </section>

      <section className="how">
        <h2>Como funciona</h2>
        <div className="how-cards">
          <div className="how-card tone-pink">
            <IconTile icon={PawPrint} size={64} />
            <h3>Tutor cadastra o pet</h3>
            <p>Conecte a carteira e cadastre seu pet. Ele ganha um NFT único que comprova a tutoria.</p>
          </div>
          <div className="how-card tone-yellow">
            <IconTile icon={Syringe} size={64} />
            <h3>Veterinário registra a vacina</h3>
            <p>Só carteiras autorizadas registram. O comprovante vai pro IPFS e o hash fica on-chain.</p>
          </div>
          <div className="how-card tone-cyan">
            <IconTile icon={ShieldCheck} size={64} />
            <h3>Qualquer pessoa verifica</h3>
            <p>Pet shops, hotéis e clínicas conferem o histórico sem precisar de login.</p>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="inner">
          <span className="row">
            <PawPrint size={20} /> PetPass · Projeto de IC — UFAL
          </span>
          {config.contractAddress && <span className="mono">Contrato {shortAddress(config.contractAddress)}</span>}
        </div>
      </footer>
    </>
  );
}
