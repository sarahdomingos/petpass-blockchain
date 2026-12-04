import { BrowserProvider, Contract, JsonRpcProvider, isError, type EventLog, type Signer } from 'ethers';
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
  if (!readProvider) readProvider = new JsonRpcProvider(config.rpcUrl, config.chainId, { staticNetwork: true, cacheTimeout: -1 });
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
  const [name, species, metadataCID, createdAt, currentTutor] = await getReadContract().getPet(petId);
  return { id: petId, name, species, metadataCID, createdAt, currentTutor };
}

/**
 * Lista os pets cujo tutor atual é `owner`.
 * O contrato não é ERC721Enumerable, então percorremos de 1 até totalPets().
 */
export async function fetchPetsByOwner(owner: string): Promise<Pet[]> {
  const total: bigint = await getReadContract().totalPets();
  const ids = Array.from({ length: Number(total) }, (_, i) => BigInt(i + 1));
  const pets = await Promise.all(ids.map((id) => fetchPet(id)));
  const target = owner.toLowerCase();
  return pets.filter((p) => p.currentTutor.toLowerCase() === target);
}

export async function fetchVaccination(id: bigint): Promise<Vaccination> {
  const [petId, veterinarian, vaccineName, metadataCID, recordHash, timestamp] = await getReadContract().getVaccination(id);
  return { id, petId, veterinarian, vaccineName, metadataCID, recordHash, timestamp };
}

export async function fetchVaccinations(petId: bigint): Promise<Vaccination[]> {
  const ids: bigint[] = await getReadContract().getVaccinationIds(petId);
  return Promise.all(ids.map((id) => fetchVaccination(id)));
}

export async function fetchOwner(): Promise<string> {
  return getReadContract().owner();
}

export async function isAuthorizedVeterinarian(address: string): Promise<boolean> {
  return getReadContract().isAuthorizedVeterinarian(address);
}

export async function isRecordHashValid(vaccinationId: bigint, hash: string): Promise<boolean> {
  return getReadContract().isRecordHashValid(vaccinationId, hash);
}

async function queryEvents(name: string, ...args: unknown[]): Promise<EventLog[]> {
  const c = getReadContract();
  const filter = c.filters[name](...args);
  const logs = await c.queryFilter(filter, config.deployBlock);
  return logs.filter((l): l is EventLog => 'args' in l);
}

/** Vacinações registradas por um veterinário (mais recentes primeiro). */
export async function fetchVaccinationsByVet(vet: string): Promise<Vaccination[]> {
  const logs = await queryEvents('VaccinationRegistered', null, null, vet);
  return logs
    .map((l) => ({
      id: l.args.vaccinationId as bigint,
      petId: l.args.petId as bigint,
      veterinarian: l.args.veterinarian as string,
      vaccineName: l.args.vaccineName as string,
      metadataCID: l.args.metadataCID as string,
      recordHash: l.args.recordHash as string,
      timestamp: l.args.timestamp as bigint
    }))
    .sort((a, b) => Number(b.timestamp - a.timestamp));
}

/** Procura uma vacinação pelo hash do registro (recordHash não é indexado, então varremos os eventos). */
export async function findVaccinationByHash(hash: string): Promise<Vaccination | null> {
  const logs = await queryEvents('VaccinationRegistered');
  const target = hash.toLowerCase();
  const log = logs.find((l) => (l.args.recordHash as string).toLowerCase() === target);
  return log ? fetchVaccination(log.args.vaccinationId as bigint) : null;
}

/** Endereços que já foram autorizados alguma vez, com o status atual. */
export async function fetchVeterinarians(): Promise<{ address: string; authorized: boolean }[]> {
  const logs = await queryEvents('VeterinarianAuthorized');
  const unique = [...new Set(logs.map((l) => (l.args.veterinarian as string).toLowerCase()))];
  return Promise.all(
    unique.map(async (address) => ({ address, authorized: await isAuthorizedVeterinarian(address) }))
  );
}

// ---------- Escritas ----------

export type TxCallbacks = { onSubmitted?: (txHash: string) => void };

async function send(
  provider: BrowserProvider,
  call: (c: Contract) => Promise<{ hash: string; wait: () => Promise<unknown> }>,
  cb?: TxCallbacks
) {
  const c = await getWriteContract(provider);
  const tx = await call(c);
  cb?.onSubmitted?.(tx.hash);
  const receipt = (await tx.wait()) as { logs: { topics: readonly string[]; data: string }[] } | null;
  return { c, txHash: tx.hash, receipt };
}

function findEvent(c: Contract, receipt: { logs: { topics: readonly string[]; data: string }[] } | null, name: string) {
  for (const log of receipt?.logs ?? []) {
    try {
      const parsed = c.interface.parseLog(log);
      if (parsed?.name === name) return parsed;
    } catch {
      // log de outro evento
    }
  }
  return null;
}

export async function registerPet(
  provider: BrowserProvider,
  input: { name: string; species: string; metadataCID: string },
  cb?: TxCallbacks
): Promise<{ petId: bigint; txHash: string }> {
  const { c, txHash, receipt } = await send(provider, (c) => c.registerPet(input.name, input.species, input.metadataCID), cb);
  const ev = findEvent(c, receipt, 'PetRegistered');
  if (!ev) throw new Error('Transação confirmada, mas o evento PetRegistered não foi encontrado.');
  return { petId: ev.args.petId as bigint, txHash };
}

export async function updatePetMetadata(provider: BrowserProvider, petId: bigint, metadataCID: string, cb?: TxCallbacks) {
  const { txHash } = await send(provider, (c) => c.updatePetMetadata(petId, metadataCID), cb);
  return { txHash };
}

export async function addVaccination(
  provider: BrowserProvider,
  input: { petId: bigint; vaccineName: string; metadataCID: string; recordHash: string },
  cb?: TxCallbacks
): Promise<{ vaccinationId: bigint; txHash: string }> {
  const { c, txHash, receipt } = await send(
    provider,
    (c) => c.addVaccination(input.petId, input.vaccineName, input.metadataCID, input.recordHash),
    cb
  );
  const ev = findEvent(c, receipt, 'VaccinationRegistered');
  if (!ev) throw new Error('Transação confirmada, mas o evento VaccinationRegistered não foi encontrado.');
  return { vaccinationId: ev.args.vaccinationId as bigint, txHash };
}

export async function setVeterinarian(provider: BrowserProvider, address: string, authorize: boolean, cb?: TxCallbacks) {
  const { txHash } = await send(
    provider,
    (c) => (authorize ? c.authorizeVeterinarian(address) : c.revokeVeterinarian(address)),
    cb
  );
  return { txHash };
}

// ---------- Erros ----------

const customErrorMessages: Record<string, string> = {
  PetNotFound: 'Pet não encontrado.',
  ERC721NonexistentToken: 'Pet não encontrado.',
  NotPetOwner: 'Esta carteira não é a tutora do pet.',
  NotAuthorizedVeterinarian: 'Esta carteira não é um veterinário autorizado.',
  OwnableUnauthorizedAccount: 'Só o administrador do contrato pode fazer isso.',
  EmptyVaccineName: 'Informe o nome da vacina.',
  EmptyMetadataCID: 'Os metadados não foram enviados ao IPFS.',
  EmptyRecordHash: 'O hash do comprovante não pode ser vazio.'
};

/** Traduz erros do ethers/contrato para uma mensagem curta em português. */
export function friendlyError(err: unknown): string {
  if (isError(err, 'ACTION_REJECTED')) return 'Você cancelou a transação na carteira.';
  if (isError(err, 'INSUFFICIENT_FUNDS')) return 'Saldo insuficiente para pagar a taxa da transação.';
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
  if (isError(err, 'NETWORK_ERROR') || isError(err, 'SERVER_ERROR') || isError(err, 'TIMEOUT')) {
    return 'Não foi possível falar com a rede. O nó/RPC está no ar?';
  }
  const anyErr = err as { code?: number; message?: string };
  if (anyErr?.code === 4001) return 'Você cancelou a transação na carteira.';
  if (anyErr?.message?.includes('Failed to fetch')) return 'Não foi possível falar com a rede. O nó/RPC está no ar?';
  if (err instanceof Error) return err.message;
  return 'Erro desconhecido.';
}
