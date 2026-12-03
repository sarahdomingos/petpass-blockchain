import { BrowserProvider, Contract, JsonRpcProvider, isError, type Signer } from 'ethers';
import abi from './PetPass.abi.json';
import { config } from '@/lib/config';

export const petPassAbi = abi;

export type Pet = {
  id: bigint;
  name: string;
  species: string;
  metadataCID: string;
  createdAt: bigint;
  currentTutor: string;
};

export type Vaccination = {
  id: bigint;
  petId: bigint;
  veterinarian: string;
  vaccineName: string;
  metadataCID: string;
  recordHash: string;
  timestamp: bigint;
};

let readProvider: JsonRpcProvider | null = null;

/** Provider só de leitura, usado nas consultas que não precisam de carteira. */
export function getReadProvider(): JsonRpcProvider {
  if (!readProvider) readProvider = new JsonRpcProvider(config.rpcUrl, config.chainId);
  return readProvider;
}

function assertAddress() {
  if (!config.contractAddress) {
    throw new Error('Endereço do contrato não configurado (NEXT_PUBLIC_PETPASS_ADDRESS).');
  }
}

export function getReadContract(): Contract {
  assertAddress();
  return new Contract(config.contractAddress, petPassAbi, getReadProvider());
}

export async function getWriteContract(provider: BrowserProvider): Promise<Contract> {
  assertAddress();
  const signer: Signer = await provider.getSigner();
  return new Contract(config.contractAddress, petPassAbi, signer);
}

// ---------- Leituras ----------

export async function fetchPet(petId: bigint): Promise<Pet> {
  const c = getReadContract();
  const [name, species, metadataCID, createdAt, currentTutor] = await c.getPet(petId);
  return { id: petId, name, species, metadataCID, createdAt, currentTutor };
}

/**
 * Lista os pets cujo tutor atual é `owner`.
 * O contrato não é ERC721Enumerable, então percorremos de 1 até totalPets().
 * Funciona bem para o MVP; com muitos pets vale trocar por leitura de eventos.
 */
export async function fetchPetsByOwner(owner: string): Promise<Pet[]> {
  const c = getReadContract();
  const total: bigint = await c.totalPets();
  const ids = Array.from({ length: Number(total) }, (_, i) => BigInt(i + 1));
  const pets = await Promise.all(ids.map((id) => fetchPet(id)));
  const target = owner.toLowerCase();
  return pets.filter((p) => p.currentTutor.toLowerCase() === target);
}

export async function fetchVaccinations(petId: bigint): Promise<Vaccination[]> {
  const c = getReadContract();
  const ids: bigint[] = await c.getVaccinationIds(petId);
  return Promise.all(
    ids.map(async (id) => {
      const [pid, veterinarian, vaccineName, metadataCID, recordHash, timestamp] =
        await c.getVaccination(id);
      return { id, petId: pid, veterinarian, vaccineName, metadataCID, recordHash, timestamp };
    })
  );
}

// ---------- Escritas ----------

/** Chama registerPet e devolve o id do pet a partir do evento PetRegistered. */
export async function registerPet(
  provider: BrowserProvider,
  input: { name: string; species: string; metadataCID: string },
  onSubmitted?: (txHash: string) => void
): Promise<{ petId: bigint; txHash: string }> {
  const c = await getWriteContract(provider);
  const tx = await c.registerPet(input.name, input.species, input.metadataCID);
  onSubmitted?.(tx.hash);
  const receipt = await tx.wait();
  for (const log of receipt?.logs ?? []) {
    try {
      const parsed = c.interface.parseLog(log);
      if (parsed?.name === 'PetRegistered') {
        return { petId: parsed.args.petId as bigint, txHash: tx.hash };
      }
    } catch {
      // log de outro evento (ex.: Transfer) que não precisamos
    }
  }
  throw new Error('Transação confirmada, mas o evento PetRegistered não foi encontrado.');
}

// ---------- Erros ----------

const customErrorMessages: Record<string, string> = {
  PetNotFound: 'Pet não encontrado.',
  NotPetOwner: 'Esta carteira não é a tutora do pet.',
  NotAuthorizedVeterinarian: 'Esta carteira não é um veterinário autorizado.',
  EmptyVaccineName: 'Informe o nome da vacina.',
  EmptyMetadataCID: 'Informe o CID dos metadados.',
  EmptyRecordHash: 'O hash do registro não pode ser vazio.'
};

/** Traduz erros do ethers/contrato para uma mensagem curta em português. */
export function friendlyError(err: unknown): string {
  if (isError(err, 'ACTION_REJECTED')) return 'Transação cancelada na carteira.';
  if (isError(err, 'CALL_EXCEPTION')) {
    let name = err.revert?.name;
    if (!name && err.data) {
      try {
        name = getReadContract().interface.parseError(err.data)?.name;
      } catch {
        // dados de revert desconhecidos
      }
    }
    if (name && customErrorMessages[name]) return customErrorMessages[name];
    return 'A transação foi revertida pelo contrato.';
  }
  if (isError(err, 'NETWORK_ERROR') || isError(err, 'SERVER_ERROR')) {
    return 'Não foi possível falar com a rede. O nó está rodando?';
  }
  if (err instanceof Error) return err.message;
  return 'Erro desconhecido.';
}
