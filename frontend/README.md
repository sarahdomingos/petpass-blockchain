# PetPass Frontend

Aplicação web do PetPass em **Next.js (App Router) + TypeScript**, usando **ethers v6** para falar com a carteira e com o contrato, e **IPFS** (Pinata ou modo local) para fotos, metadados e comprovantes.

O visual segue o protótipo **"PetPass v2 — Pop"** do Figma. Cores, fontes e raios ficam em variáveis no topo de `src/app/globals.css`.

## Telas e fluxos

| Rota | Quem usa | O que faz |
|---|---|---|
| `/` | todo mundo | Apresentação e "Como funciona" |
| `/entrar` | todo mundo | Login com carteira: escolhe **tutor**, **veterinário** ou **administrador**. O app confere no contrato se a carteira tem o papel. |
| `/pets` | tutor | Painel: pets da carteira, total de vacinas, próxima dose e atividade recente |
| `/pets/cadastrar` | tutor | Cadastro com **foto** → IPFS → `registerPet` (emite o NFT) |
| `/pets/[id]` | público / tutor | Perfil do pet, histórico vacinal com comprovantes, próxima dose, dados on-chain. O tutor pode **trocar a foto** (`updatePetMetadata`). |
| `/veterinario` | veterinário autorizado | Busca o pet pelo ID, registra vacina com comprovante → IPFS + hash → `addVaccination` |
| `/verificar` | público, sem carteira | Busca por **ID do pet** ou **hash do comprovante**; confere um arquivo com `isRecordHashValid` |
| `/admin` | dono do contrato | Autoriza e revoga veterinários |

**Sair:** o botão ao lado do endereço na barra do topo desconecta. A MetaMask não tem logout de verdade, então o app guarda que você saiu e tenta revogar a permissão do site na carteira.

### O que vai para onde

- **On-chain (contrato):** nome e espécie do pet, CID dos metadados, dono (NFT); nome da vacina, CID dos metadados, `recordHash`, veterinário e data.
- **IPFS:**
  - metadados do pet (JSON): nome, espécie, raça, nascimento, `image` (`ipfs://<cid>` da foto);
  - metadados da vacina (JSON): vacina, lote, data de aplicação, próxima dose, `proof` (`ipfs://<cid>` do comprovante) e `proofHash`;
  - os arquivos (foto e comprovante).
- **`recordHash`** = `keccak256` dos bytes do arquivo do comprovante. Quem tem o arquivo consegue provar que ele é o mesmo registrado.

Não coloque dados pessoais do tutor nesses campos: tudo no IPFS e na blockchain é público.

## Estrutura

```text
frontend/
├── public/hero.svg              # ilustração da tela inicial (exportada do Figma)
├── scripts/sync-abi.mjs         # copia a ABI compilada do contrato para o frontend
└── src/
    ├── app/                     # rotas (App Router)
    │   ├── api/ipfs/            # POST: envia arquivo ao IPFS · GET [cid]: abre um CID
    │   ├── entrar/  pets/  veterinario/  verificar/  admin/
    │   ├── layout.tsx           # fontes (Nunito, JetBrains Mono), navbar, WalletProvider
    │   └── globals.css          # guia visual (tokens + componentes)
    ├── components/              # Navbar, WalletGate, PetCard, PetAvatar, VaccineCard
    │   └── ui/                  # IconTile, CheckCircle, FileDrop, TxStatusBox
    └── lib/
        ├── config.ts            # variáveis NEXT_PUBLIC_*
        ├── contract/            # ABI + leituras/escritas/eventos do PetPass + mensagens de erro
        ├── ipfs.ts              # upload de arquivo/JSON, leitura de JSON, hash de arquivo
        ├── server/ipfs-store.ts # Pinata ou armazenamento local (só no servidor)
        ├── useTx.ts             # estados de operação: enviando, assinar, pendente, sucesso, erro
        ├── usePetData.ts        # cache de metadados do IPFS
        └── wallet/              # WalletProvider / useWallet (conectar, sair, trocar rede)
```

Os ícones são da biblioteca [Lucide](https://lucide.dev) (`lucide-react`).

## Rodando localmente

Em três terminais, na raiz do repositório:

```bash
pnpm install

# 1. nó Ethereum local (deixe aberto)
pnpm contracts:node

# 2. deploy do contrato no nó local
pnpm contracts:deploy:local

# 3. frontend
cp frontend/.env.example frontend/.env.local   # ajuste o endereço se o deploy devolver outro
pnpm frontend:dev
```

Abra http://localhost:3000.

### MetaMask na rede local

1. Adicione a rede: RPC `http://127.0.0.1:8545`, Chain ID `31337`, moeda `ETH`.
2. Importe contas de teste que o `pnpm contracts:node` mostra no terminal (são chaves públicas de teste, **nunca** use em rede real):
   - **Account #0**: é quem fez o deploy, então é o **administrador**;
   - **Account #1**: use como **tutor**;
   - **Account #2**: use como **veterinário**.
3. Se reiniciar o nó, na MetaMask use *Configurações → Avançado → Limpar dados da guia de atividade* para zerar o nonce.

### IPFS

- **Com Pinata:** crie uma conta em https://app.pinata.cloud, gere uma API Key (JWT) e coloque em `PINATA_JWT` no `frontend/.env.local`. O JWT fica só no servidor do Next.
- **Sem Pinata (modo local):** deixe `PINATA_JWT` vazio. Os arquivos ficam em `frontend/.ipfs-dev/` (ignorado pelo git) com CIDs reais calculados localmente, mas **não** são publicados na rede IPFS. Serve para desenvolver e para a demo local.

## Roteiro de demonstração

1. **Admin** (Account #0): `/entrar` → *Sou o administrador* → autorize o endereço da Account #2.
2. **Tutor** (Account #1): `/entrar` → *Sou tutor* → *Cadastrar pet* com foto → confirme na MetaMask → abre a página do pet com a foto.
3. Ainda como tutor: *Trocar foto do pet* → nova foto aparece depois da transação.
4. **Veterinário** (Account #2): `/entrar` → *Sou veterinário* → busque o pet pelo ID → preencha a vacina, anexe um PDF ou foto do comprovante, coloque uma próxima dose → assine.
5. **Tutor**: o histórico mostra a vacina com o botão *Comprovante* e o card de próxima dose; o painel `/pets` mostra os totais.
6. **Qualquer pessoa** (pode ser sem carteira): `/verificar?pet=1` → *Conferir um comprovante* → solte o mesmo arquivo (**válido**) e depois um arquivo diferente (**não corresponde**).
7. Na página do pet, *Compartilhar verificação* copia o link público.

## Variáveis de ambiente

Veja `.env.example`. As `NEXT_PUBLIC_*` são lidas no navegador; `PINATA_JWT` fica só no servidor.

Na **Sepolia**: `NEXT_PUBLIC_PETPASS_ADDRESS` = endereço do deploy, `NEXT_PUBLIC_CHAIN_ID=11155111`, `NEXT_PUBLIC_RPC_URL` = URL de RPC (Alchemy, Infura…) e `NEXT_PUBLIC_DEPLOY_BLOCK` = bloco do deploy. Alguns RPCs limitam a busca de eventos por intervalo de blocos; com o bloco do deploy configurado isso não costuma ser problema.

## Quando o contrato mudar

```bash
pnpm contracts:compile
pnpm --filter @petpass/frontend sync-abi
```

## Status das tasks (Dev 2)

- **PET-003 / PET-014:** guia visual em `globals.css`, componentes base, layout responsivo (testado em 390 px e 1440 px).
- **PET-013, 015, 016, 017:** base, cadastro, painel do tutor, detalhes e histórico.
- **PET-018:** upload no IPFS (Pinata ou modo local), foto do pet, troca de foto, comprovantes.
- **PET-019:** painel do veterinário com `addVaccination`.
- **PET-020:** verificação pública por pet, por hash e por arquivo.
- **PET-022:** estados de operação (enviando, assinar, pendente, sucesso, erro), mensagens traduzidas dos erros do contrato e da carteira, troca de rede.
- **PET-026:** este README e o roteiro de demonstração.
- Falta: testar tudo na **Sepolia** (PET-021 e PET-023) depois do deploy do contrato (PET-012).
