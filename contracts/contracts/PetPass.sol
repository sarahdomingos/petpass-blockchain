// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title PetPass
 * @notice Carteira digital de vacinação para pets com registro verificável na blockchain Ethereum.
 * @dev Cada pet é representado por um NFT ERC-721. O detentor do NFT é considerado
 *      o tutor atual do pet. Veterinários autorizados podem registrar vacinas.
 */
contract PetPass is ERC721, Ownable {
    uint256 private _nextPetId = 1;
    uint256 private _nextVaccinationId = 1;

    struct Pet {
        string name;
        string species;
        string metadataCID;
        uint256 createdAt;
    }

    struct Vaccination {
        uint256 petId;
        address veterinarian;
        string vaccineName;
        string metadataCID;
        bytes32 recordHash;
        uint256 timestamp;
    }

    mapping(uint256 => Pet) private _pets;
    mapping(uint256 => uint256[]) private _vaccinationIdsByPet;
    mapping(uint256 => Vaccination) private _vaccinations;
    mapping(address => bool) private _authorizedVeterinarians;

    error PetNotFound(uint256 petId);
    error NotPetOwner(uint256 petId, address caller);
    error NotAuthorizedVeterinarian(address veterinarian);
    error EmptyVaccineName();
    error EmptyMetadataCID();
    error EmptyRecordHash();

    event PetRegistered(
        uint256 indexed petId,
        address indexed tutor,
        string name,
        string species,
        string metadataCID,
        uint256 timestamp
    );

    event VeterinarianAuthorized(address indexed veterinarian, address indexed authorizedBy);
    event VeterinarianRevoked(address indexed veterinarian, address indexed revokedBy);

    event VaccinationRegistered(
        uint256 indexed vaccinationId,
        uint256 indexed petId,
        address indexed veterinarian,
        string vaccineName,
        string metadataCID,
        bytes32 recordHash,
        uint256 timestamp
    );

    event PetMetadataUpdated(uint256 indexed petId, string metadataCID, address indexed updatedBy);

    modifier onlyPetOwner(uint256 petId) {
        if (ownerOf(petId) != _msgSender()) {
            revert NotPetOwner(petId, _msgSender());
        }
        _;
    }

    modifier onlyAuthorizedVeterinarian() {
        if (!_authorizedVeterinarians[_msgSender()]) {
            revert NotAuthorizedVeterinarian(_msgSender());
        }
        _;
    }

    constructor() ERC721("PetPass Record", "PETPASS") Ownable(_msgSender()) {}

    /**
     * @notice Registra um novo pet e emite um NFT para a carteira do tutor.
     * @param name Nome do pet.
     * @param species Espécie do pet.
     * @param metadataCID CID dos metadados detalhados armazenados off-chain.
     * @return petId Identificador único do pet.
     */
    function registerPet(
        string calldata name,
        string calldata species,
        string calldata metadataCID
    ) external returns (uint256 petId) {
        if (bytes(metadataCID).length == 0) {
            revert EmptyMetadataCID();
        }

        petId = _nextPetId++;

        _pets[petId] = Pet({
            name: name,
            species: species,
            metadataCID: metadataCID,
            createdAt: block.timestamp
        });

        _safeMint(_msgSender(), petId);

        emit PetRegistered(petId, _msgSender(), name, species, metadataCID, block.timestamp);
    }

    /**
     * @notice Autoriza um endereço a registrar vacinas.
     * @dev Apenas o proprietário do contrato pode chamar esta função.
     */
    function authorizeVeterinarian(address veterinarian) external onlyOwner {
        _authorizedVeterinarians[veterinarian] = true;

        emit VeterinarianAuthorized(veterinarian, _msgSender());
    }

    /**
     * @notice Revoga a permissão de um veterinário.
     * @dev Apenas o proprietário do contrato pode chamar esta função.
     */
    function revokeVeterinarian(address veterinarian) external onlyOwner {
        _authorizedVeterinarians[veterinarian] = false;

        emit VeterinarianRevoked(veterinarian, _msgSender());
    }

    /**
     * @notice Registra uma vacina aplicada em um pet.
     * @param petId Identificador do pet.
     * @param vaccineName Nome ou código da vacina.
     * @param metadataCID CID dos metadados detalhados no IPFS.
     * @param recordHash Hash do conteúdo clínico/comprovante para verificação de integridade.
     * @return vaccinationId Identificador único da vacinação.
     */
    function addVaccination(
        uint256 petId,
        string calldata vaccineName,
        string calldata metadataCID,
        bytes32 recordHash
    ) external onlyAuthorizedVeterinarian returns (uint256 vaccinationId) {
        if (_ownerOf(petId) == address(0)) {
            revert PetNotFound(petId);
        }

        if (bytes(vaccineName).length == 0) {
            revert EmptyVaccineName();
        }

        if (bytes(metadataCID).length == 0) {
            revert EmptyMetadataCID();
        }

        if (recordHash == bytes32(0)) {
            revert EmptyRecordHash();
        }

        vaccinationId = _nextVaccinationId++;

        _vaccinations[vaccinationId] = Vaccination({
            petId: petId,
            veterinarian: _msgSender(),
            vaccineName: vaccineName,
            metadataCID: metadataCID,
            recordHash: recordHash,
            timestamp: block.timestamp
        });

        _vaccinationIdsByPet[petId].push(vaccinationId);

        emit VaccinationRegistered(
            vaccinationId,
            petId,
            _msgSender(),
            vaccineName,
            metadataCID,
            recordHash,
            block.timestamp
        );
    }

    /**
     * @notice Atualiza o CID dos metadados do pet.
     * @dev Apenas o tutor atual pode atualizar os metadados.
     */
    function updatePetMetadata(
        uint256 petId,
        string calldata metadataCID
    ) external onlyPetOwner(petId) {
        if (bytes(metadataCID).length == 0) {
            revert EmptyMetadataCID();
        }

        _pets[petId].metadataCID = metadataCID;

        emit PetMetadataUpdated(petId, metadataCID, _msgSender());
    }

    /**
     * @notice Retorna os dados básicos de um pet.
     */
    function getPet(
        uint256 petId
    )
        external
        view
        returns (
            string memory name,
            string memory species,
            string memory metadataCID,
            uint256 createdAt,
            address currentTutor
        )
    {
        if (_ownerOf(petId) == address(0)) {
            revert PetNotFound(petId);
        }

        Pet memory pet = _pets[petId];

        return (pet.name, pet.species, pet.metadataCID, pet.createdAt, ownerOf(petId));
    }

    /**
     * @notice Retorna os identificadores de todas as vacinações registradas para um pet.
     */
    function getVaccinationIds(uint256 petId) external view returns (uint256[] memory) {
        if (_ownerOf(petId) == address(0)) {
            revert PetNotFound(petId);
        }

        return _vaccinationIdsByPet[petId];
    }

    /**
     * @notice Retorna os dados de uma vacinação específica.
     */
    function getVaccination(
        uint256 vaccinationId
    )
        external
        view
        returns (
            uint256 petId,
            address veterinarian,
            string memory vaccineName,
            string memory metadataCID,
            bytes32 recordHash,
            uint256 timestamp
        )
    {
        Vaccination memory vaccination = _vaccinations[vaccinationId];

        return (
            vaccination.petId,
            vaccination.veterinarian,
            vaccination.vaccineName,
            vaccination.metadataCID,
            vaccination.recordHash,
            vaccination.timestamp
        );
    }

    /**
     * @notice Verifica se um endereço é veterinário autorizado.
     */
    function isAuthorizedVeterinarian(address veterinarian) external view returns (bool) {
        return _authorizedVeterinarians[veterinarian];
    }

    /**
     * @notice Verifica se um registro vacinal é íntegro ao comparar seu hash.
     * @param vaccinationId Identificador da vacinação.
     * @param expectedHash Hash calculado off-chain a partir do conteúdo original.
     */
    function isRecordHashValid(
        uint256 vaccinationId,
        bytes32 expectedHash
    ) external view returns (bool) {
        return _vaccinations[vaccinationId].recordHash == expectedHash;
    }

    /**
     * @notice Retorna o total de pets registrados.
     */
    function totalPets() external view returns (uint256) {
        return _nextPetId - 1;
    }

    /**
     * @notice Retorna o total de vacinações registradas.
     */
    function totalVaccinations() external view returns (uint256) {
        return _nextVaccinationId - 1;
    }
}
