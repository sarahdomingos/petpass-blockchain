# Arquitetura do PetPass

## Visão geral

O PetPass é composto por:

- **Smart contract Ethereum:** gerencia identidade dos pets, permissões de veterinários, registros vacinais e verificação de integridade.
- **Frontend web:** permite que tutores e veterinários interajam com o contrato por meio de uma carteira Ethereum.
- **Armazenamento off-chain:** guarda metadados detalhados e comprovantes, com o CID registrado on-chain.

## Regras de negócio

- Cada pet possui um registro único representado por um NFT ERC-721.
- O detentor do NFT é considerado o tutor atual do pet.
- Somente veterinários autorizados podem registrar vacinas.
- Cada registro vacinal possui timestamp, CID do IPFS e hash do conteúdo.
- Dados pessoais sensíveis não devem ser armazenados on-chain.
- A transferência do NFT representa mudança de tutoria do pet.

## Camadas

| Camada | Responsabilidade |
|---|---|
| Smart contract | Regras de negócio, permissões, propriedade do registro e integridade |
| Frontend | Experiência do usuário, carteira, formulários e visualização de dados |
| IPFS | Armazenamento de metadados e comprovantes |
| Ethereum | Registro imutável das operações essenciais |

## Próximos passos

1. Implementar o contrato `PetPass.sol`.
2. Implementar testes automatizados.
3. Criar o frontend e integrar com a carteira.
4. Integrar upload e recuperação de arquivos no IPFS.
