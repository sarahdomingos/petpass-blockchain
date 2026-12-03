import Link from 'next/link';

export default function HomePage() {
  return (
    <>
      <section className="stack">
        <h1>A carteira de vacinação do seu pet, registrada na blockchain.</h1>
        <p className="muted">
          Veterinários autorizados registram cada vacina aplicada. O tutor acompanha o histórico completo pela
          carteira Ethereum, e qualquer pessoa pode verificar que o registro é verdadeiro.
        </p>
        <div className="row" style={{ justifyContent: 'flex-start' }}>
          <Link className="button" href="/pets">
            Ver meus pets
          </Link>
          <Link className="button secondary" href="/verificar">
            Verificar um registro
          </Link>
        </div>
      </section>

      <section className="grid">
        <div className="card">
          <h3>1. Tutor cadastra o pet</h3>
          <p className="muted">O pet recebe um NFT único (PetRecord) que comprova a tutoria.</p>
        </div>
        <div className="card">
          <h3>2. Veterinário registra a vacina</h3>
          <p className="muted">Só carteiras autorizadas registram vacinas, com CID do comprovante e hash on-chain.</p>
        </div>
        <div className="card">
          <h3>3. Qualquer pessoa verifica</h3>
          <p className="muted">O histórico e o hash do registro podem ser conferidos sem login.</p>
        </div>
      </section>
    </>
  );
}
