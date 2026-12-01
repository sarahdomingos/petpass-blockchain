# PetPass Frontend

Aplicação web do PetPass em Next.js (App Router) + TypeScript, usando `ethers` v6 para falar com a carteira e com o contrato.

> O visual atual é provisório e neutro. Cores, fontes e espaçamentos estão centralizados em variáveis CSS no topo de `src/app/globals.css`.

## Estrutura

```text
frontend/
├── scripts/sync-abi.mjs         # copia a ABI compilada do contrato para o frontend
└── src/
    ├── app/                     # rotas (App Router)
    │   ├── page.tsx             # /                 início
    │   ├── pets/page.tsx        # /pets             meus pets (PET-016)
    │   ├── pets/cadastrar/      # /pets/cadastrar   cadastro de pet (PET-015)
    │   ├── pets/[id]/           # /pets/:id         detalhes + histórico vacinal (PET-017)
    │   ├── veterinario/         # /veterinario      painel do veterinário (PET-019, a fazer)
    │   └── verificar/           # /verificar        verificação pública (PET-020, a fazer)
    ├── components/              # Navbar, ConnectButton, WalletGate
    ├── lib/
    │   ├── config.ts            # variáveis NEXT_PUBLIC_*
    │   ├── format.ts            # formatação de endereço, hash e data
    │   ├── contract/            # ABI + funções de leitura/escrita do PetPass
    │   └── wallet/              # WalletProvider / useWallet (MetaMask)
    └── types/ethereum.d.ts      # tipagem de window.ethereum
```

## Rodando localmente com o nó do Hardhat

Em três terminais, na raiz do repositório:

```bash
# 1. nó Ethereum local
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
2. Importe uma das contas de teste que o `pnpm contracts:node` mostra no terminal (são chaves públicas de teste, nunca use em rede real).
3. Se reiniciar o nó, use "Limpar dados da guia de atividade" na conta da MetaMask para zerar o nonce.

## Variáveis de ambiente

Veja `.env.example`. Todas começam com `NEXT_PUBLIC_` porque são lidas no navegador.

## Quando o contrato mudar

```bash
pnpm contracts:compile
pnpm --filter @petpass/frontend sync-abi
```

## Status das tasks

- PET-003 (parte técnica): estrutura de pastas e rotas. Guia visual ainda a definir.
- PET-013: Next.js + TypeScript + conexão com MetaMask, mostra o endereço e a rede, pede troca de rede se necessário.
- PET-015: cadastro de pet chamando `registerPet`, com estados de assinatura, pendente, sucesso e erro. O CID ainda é digitado à mão (upload no IPFS é o PET-018).
- PET-016: lista os pets da carteira conectada.
- PET-017: detalhes do pet e histórico vacinal (página pública, lê pelo RPC sem precisar de carteira).
