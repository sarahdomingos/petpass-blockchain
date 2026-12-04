'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { WalletGate } from '@/components/WalletGate';
import { FileDrop } from '@/components/ui/FileDrop';
import { TxStatusBox } from '@/components/ui/TxStatusBox';
import { registerPet } from '@/lib/contract/petpass';
import { toIpfsUri, uploadFile, uploadJSON, type PetMetadata } from '@/lib/ipfs';
import { useWallet } from '@/lib/wallet/WalletProvider';
import { useTx } from '@/lib/useTx';
import { todayISO } from '@/lib/format';

export default function RegisterPetPage() {
  return (
    <main className="page">
      <div className="page-head">
        <div className="title">
          <Link href="/pets" className="round-btn light lg" aria-label="Voltar para Meus pets">
            <ArrowLeft size={22} />
          </Link>
          <div>
            <h1>Cadastrar pet</h1>
            <p className="muted">Ao confirmar, um NFT PetRecord é emitido para a sua carteira.</p>
          </div>
        </div>
      </div>
      <WalletGate>
        <RegisterPetForm />
      </WalletGate>
    </main>
  );
}

function RegisterPetForm() {
  const { provider } = useWallet();
  const router = useRouter();
  const { status, run, busy } = useTx();
  const [form, setForm] = useState({ name: '', species: '', breed: '', birthDate: '' });
  const [photo, setPhoto] = useState<File | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!provider) return;
    const result = await run(
      async (h) => {
        let image: string | undefined;
        if (photo) {
          h.step('Enviando a foto para o IPFS…');
          image = toIpfsUri(await uploadFile(photo));
        }
        h.step('Enviando os dados do pet para o IPFS…');
        const meta: PetMetadata = {
          name: form.name.trim(),
          species: form.species.trim(),
          breed: form.breed.trim() || undefined,
          birthDate: form.birthDate || undefined,
          image,
          updatedAt: new Date().toISOString()
        };
        const metadataCID = await uploadJSON(meta, `pet-${meta.name}.json`);
        h.signing();
        return registerPet(provider, { name: meta.name, species: meta.species, metadataCID }, { onSubmitted: h.submitted });
      },
      (r) => `Pet cadastrado! NFT #${r.petId} emitido. Abrindo a página do pet…`
    );
    if (result) setTimeout(() => router.push(`/pets/${result.petId}`), 900);
  }

  return (
    <form className="two-col" onSubmit={onSubmit}>
      <div className="card form tone-white">
        <h2>Dados do pet</h2>
        <div className="field-row">
          <label className="field">
            Nome
            <input value={form.name} onChange={set('name')} placeholder="Ex.: Thor" required maxLength={60} />
          </label>
          <label className="field">
            Espécie
            <input value={form.species} onChange={set('species')} placeholder="Ex.: Cachorro" required list="especies" maxLength={40} />
            <datalist id="especies">
              <option value="Cachorro" />
              <option value="Gato" />
              <option value="Pássaro" />
              <option value="Coelho" />
            </datalist>
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            Raça
            <input value={form.breed} onChange={set('breed')} placeholder="Ex.: Golden Retriever" maxLength={60} />
          </label>
          <label className="field">
            Data de nascimento
            <input type="date" value={form.birthDate} onChange={set('birthDate')} max={todayISO()} />
          </label>
        </div>
        <div className="field">
          Foto do pet
          <FileDrop
            file={photo}
            onChange={setPhoto}
            accept="image/*"
            kind="image"
            title="Arraste a foto do pet ou clique para enviar"
            hint="A foto vai para o IPFS — só o CID fica registrado no contrato"
            tone="pink"
          />
        </div>
        <TxStatusBox status={status} />
        <div className="actions">
          <Link className="btn light" href="/pets">
            Cancelar
          </Link>
          <button className="btn dark" type="submit" disabled={busy}>
            {busy ? 'Aguarde…' : 'Cadastrar e emitir NFT'}
          </button>
        </div>
      </div>

      <aside className="stack-lg">
        <div className="card tone-yellow">
          <h3>O que acontece</h3>
          {['A foto e os dados vão para o IPFS', 'Você assina a transação na MetaMask', 'registerPet() emite o NFT do pet', 'Você vira o tutor registrado'].map(
            (t, i) => (
              <div className="row" key={t}>
                <span className="round-btn dark" style={{ width: 32, height: 32, fontWeight: 900 }}>
                  {i + 1}
                </span>
                <span className="bold">{t}</span>
              </div>
            )
          )}
        </div>
        <div className="card compact tone-cyan-soft">
          <h4>Privacidade</h4>
          <p className="small">
            Não coloque dados pessoais do tutor (nome, telefone, endereço). Tudo que vai para o IPFS e para a blockchain é público.
          </p>
        </div>
      </aside>
    </form>
  );
}
