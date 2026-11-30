# Deploy do PetPass

## Redes suportadas

| Rede | Uso | Configuração |
|---|---|---|
| Hardhat Network | Desenvolvimento e testes locais | Padrão do Hardhat |
| Ethereum Sepolia | Testes públicos e demonstração | `SEPOLIA_RPC_URL` e `DEPLOYER_PRIVATE_KEY` |
| Ethereum Mainnet | Produção | Não utilizar sem auditoria e revisão de segurança |

## Deploy local

```bash
pnpm contracts:node
pnpm contracts:deploy:local
```

## Deploy em Sepolia

1. Configure o arquivo `.env` com base no `.env.example`.
2. Obtenha ETH de teste para a carteira de deploy.
3. Execute:

```bash
pnpm contracts:deploy:sepolia
```

4. Copie o endereço do contrato para `PETPASS_CONTRACT_ADDRESS`.
5. Verifique o contrato:

```bash
pnpm contracts:verify:sepolia
```

## Boas práticas

- Nunca utilize a chave privada de uma carteira principal.
- Utilize uma carteira exclusiva para deploy em testnet.
- Registre o endereço do contrato e a versão do código após cada deploy.
- Execute a suíte completa de testes antes de qualquer deploy.
