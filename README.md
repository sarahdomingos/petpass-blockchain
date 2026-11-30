# PetPass

**PetPass** é uma carteira digital de vacinação para pets com registro verificável na blockchain Ethereum. O sistema permite que tutores cadastrem pets, veterinários autorizados registrem vacinas e qualquer pessoa consulte/verifique o histórico vacinal.

## Estrutura do repositório

```text
petpass/
├── contracts/                  # Contratos Solidity, testes, scripts e deploy
│   ├── contracts/              # Código-fonte Solidity
│   ├── ignition/               # Módulos de deploy com Hardhat Ignition
│   ├── scripts/                # Scripts de deploy, verificação e utilitários
│   ├── test/                   # Testes automatizados
│   ├── hardhat.config.ts
│   └── package.json
├── frontend/                   # Aplicação web do PetPass (a ser criada)
├── docs/                       # Documentação técnica e de produto
├── .github/workflows/          # CI/CD
├── .env.example
├── package.json
└── pnpm-workspace.yaml
```

## Requisitos

- Node.js 22 ou superior
- pnpm 9 ou superior
- MetaMask ou outra carteira compatível com EVM
- Conta com ETH de teste para deploy em Sepolia

## Instalação

```bash
pnpm install
pnpm contracts:install
```

## Comandos principais

```bash
# Compilar contratos
pnpm contracts:compile

# Executar testes
pnpm contracts:test

# Iniciar nó Ethereum local
pnpm contracts:node

# Deploy em rede local
pnpm contracts:deploy:local

# Deploy em Sepolia
pnpm contracts:deploy:sepolia

# Verificar contrato na Etherscan
pnpm contracts:verify:sepolia
```

## Configuração de ambiente

Copie o arquivo de exemplo e preencha as variáveis necessárias:

```bash
cp .env.example .env
```

Nunca versione o arquivo `.env`, chaves privadas ou segredos de API.

## Rede recomendada para desenvolvimento

- **Local:** Hardhat Network
- **Testnet:** Ethereum Sepolia
- **Mainnet:** não utilizar durante o desenvolvimento inicial

## Frontend

A pasta `frontend/` está reservada para a aplicação web. Por enquanto, ela permanece vazia e será implementada posteriormente.
