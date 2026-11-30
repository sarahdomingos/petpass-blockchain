import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";

describe("PetPass", () => {
  async function deployPetPassFixture() {
    const [owner, tutor, veterinarian, anotherVeterinarian, attacker] =
      await ethers.getSigners();

    const PetPass = await ethers.getContractFactory("PetPass");
    const petPass = await PetPass.deploy();

    await petPass.waitForDeployment();

    return {
      petPass,
      owner,
      tutor,
      veterinarian,
      anotherVeterinarian,
      attacker,
    };
  }

  async function registerPetFixture() {
    const { petPass, owner, tutor, veterinarian, attacker } = await loadFixture(
      deployPetPassFixture
    );

    await petPass
      .connect(tutor)
      .registerPet("Rex", "Cão", "ipfs://pet-metadata-cid");

    await petPass.connect(owner).authorizeVeterinarian(veterinarian.address);

    return { petPass, owner, tutor, veterinarian, attacker };
  }

  describe("Deployment", () => {
    it("deve definir o nome e o símbolo corretamente", async () => {
      const { petPass } = await loadFixture(deployPetPassFixture);

      expect(await petPass.name()).to.equal("PetPass Record");
      expect(await petPass.symbol()).to.equal("PETPASS");
    });

    it("deve definir o deployer como proprietário do contrato", async () => {
      const { petPass, owner } = await loadFixture(deployPetPassFixture);

      expect(await petPass.owner()).to.equal(owner.address);
    });

    it("deve iniciar sem pets e sem vacinações registradas", async () => {
      const { petPass } = await loadFixture(deployPetPassFixture);

      expect(await petPass.totalPets()).to.equal(0);
      expect(await petPass.totalVaccinations()).to.equal(0);
    });
  });

  describe("registerPet", () => {
    it("deve registrar um pet e emitir um NFT para o tutor", async () => {
      const { petPass, tutor } = await loadFixture(deployPetPassFixture);

      const tx = await petPass
  .connect(tutor)
  .registerPet("Rex", "Cão", "ipfs://pet-metadata-cid");

  const receipt = await tx.wait();
  const block = await ethers.provider.getBlock(receipt!.blockNumber);

  await expect(tx)
    .to.emit(petPass, "PetRegistered")
    .withArgs(
      1,
      tutor.address,
      "Rex",
      "Cão",
      "ipfs://pet-metadata-cid",
      block!.timestamp
    );

      expect(await petPass.ownerOf(1)).to.equal(tutor.address);
      expect(await petPass.balanceOf(tutor.address)).to.equal(1);
      expect(await petPass.totalPets()).to.equal(1);
    });

    it("deve armazenar os dados básicos do pet", async () => {
      const { petPass, tutor } = await loadFixture(deployPetPassFixture);

      await petPass
        .connect(tutor)
        .registerPet("Rex", "Cão", "ipfs://pet-metadata-cid");

      const pet = await petPass.getPet(1);

      expect(pet.name).to.equal("Rex");
      expect(pet.species).to.equal("Cão");
      expect(pet.metadataCID).to.equal("ipfs://pet-metadata-cid");
      expect(pet.currentTutor).to.equal(tutor.address);
      expect(pet.createdAt).to.be.greaterThan(0);
    });

    it("deve incrementar o identificador do pet a cada registro", async () => {
      const { petPass, tutor } = await loadFixture(deployPetPassFixture);

      await petPass
        .connect(tutor)
        .registerPet("Rex", "Cão", "ipfs://rex-metadata-cid");

      await petPass
        .connect(tutor)
        .registerPet("Mia", "Gato", "ipfs://mia-metadata-cid");

      expect(await petPass.ownerOf(1)).to.equal(tutor.address);
      expect(await petPass.ownerOf(2)).to.equal(tutor.address);
      expect(await petPass.totalPets()).to.equal(2);
    });

    it("deve reverter quando o CID dos metadados for vazio", async () => {
      const { petPass, tutor } = await loadFixture(deployPetPassFixture);

      await expect(
        petPass.connect(tutor).registerPet("Rex", "Cão", "")
      ).to.be.revertedWithCustomError(petPass, "EmptyMetadataCID");
    });
  });

  describe("Veterinarians", () => {
    it("deve autorizar um veterinário", async () => {
      const { petPass, owner, veterinarian } = await loadFixture(
        deployPetPassFixture
      );

      await expect(
        petPass.connect(owner).authorizeVeterinarian(veterinarian.address)
      )
        .to.emit(petPass, "VeterinarianAuthorized")
        .withArgs(veterinarian.address, owner.address);

      expect(
        await petPass.isAuthorizedVeterinarian(veterinarian.address)
      ).to.equal(true);
    });

    it("deve revogar um veterinário autorizado", async () => {
      const { petPass, owner, veterinarian } = await loadFixture(
        deployPetPassFixture
      );

      await petPass
        .connect(owner)
        .authorizeVeterinarian(veterinarian.address);

      await expect(
        petPass.connect(owner).revokeVeterinarian(veterinarian.address)
      )
        .to.emit(petPass, "VeterinarianRevoked")
        .withArgs(veterinarian.address, owner.address);

      expect(
        await petPass.isAuthorizedVeterinarian(veterinarian.address)
      ).to.equal(false);
    });

    it("deve reverter quando um usuário comum tentar autorizar um veterinário", async () => {
      const { petPass, tutor, veterinarian } = await loadFixture(
        deployPetPassFixture
      );

      await expect(
        petPass.connect(tutor).authorizeVeterinarian(veterinarian.address)
      ).to.be.revertedWithCustomError(
        petPass,
        "OwnableUnauthorizedAccount"
      );
    });

    it("deve reverter quando um usuário comum tentar revogar um veterinário", async () => {
      const { petPass, owner, tutor, veterinarian } = await loadFixture(
        deployPetPassFixture
      );

      await petPass
        .connect(owner)
        .authorizeVeterinarian(veterinarian.address);

      await expect(
        petPass.connect(tutor).revokeVeterinarian(veterinarian.address)
      ).to.be.revertedWithCustomError(
        petPass,
        "OwnableUnauthorizedAccount"
      );
    });
  });

  describe("addVaccination", () => {
    const recordHash = ethers.id("registro-vacinal-rex-v10");

    it("deve registrar uma vacina quando chamado por um veterinário autorizado", async () => {
      const { petPass, tutor, veterinarian } = await loadFixture(
        registerPetFixture
      );

      const tx = await petPass
      .connect(veterinarian)
      .addVaccination(
        1,
        "V10",
        "ipfs://vaccination-metadata-cid",
        recordHash
      );

    const receipt = await tx.wait();
    const block = await ethers.provider.getBlock(receipt!.blockNumber);

    await expect(tx)
      .to.emit(petPass, "VaccinationRegistered")
      .withArgs(
        1,
        1,
        veterinarian.address,
        "V10",
        "ipfs://vaccination-metadata-cid",
        recordHash,
        block!.timestamp
      );

      expect(await petPass.totalVaccinations()).to.equal(1);

      const vaccinationIds = await petPass.getVaccinationIds(1);
      expect(vaccinationIds.length).to.equal(1);
      expect(vaccinationIds[0]).to.equal(1);
    });

    it("deve armazenar corretamente os dados da vacinação", async () => {
      const { petPass, veterinarian } = await loadFixture(registerPetFixture);

      await petPass
        .connect(veterinarian)
        .addVaccination(
          1,
          "V10",
          "ipfs://vaccination-metadata-cid",
          recordHash
        );

      const vaccination = await petPass.getVaccination(1);

      expect(vaccination.petId).to.equal(1);
      expect(vaccination.veterinarian).to.equal(veterinarian.address);
      expect(vaccination.vaccineName).to.equal("V10");
      expect(vaccination.metadataCID).to.equal(
        "ipfs://vaccination-metadata-cid"
      );
      expect(vaccination.recordHash).to.equal(recordHash);
      expect(vaccination.timestamp).to.be.greaterThan(0);
    });

    it("deve permitir que o mesmo veterinário registre várias vacinas para o mesmo pet", async () => {
      const { petPass, veterinarian } = await loadFixture(registerPetFixture);

      await petPass
        .connect(veterinarian)
        .addVaccination(
          1,
          "V10",
          "ipfs://v10-metadata-cid",
          ethers.id("v10-record")
        );

      await petPass
        .connect(veterinarian)
        .addVaccination(
          1,
          "Gripe Canina",
          "ipfs://gripe-metadata-cid",
          ethers.id("gripe-record")
        );

      const vaccinationIds = await petPass.getVaccinationIds(1);

      expect(vaccinationIds.length).to.equal(2);
      expect(await petPass.totalVaccinations()).to.equal(2);
    });

    it("deve reverter quando o veterinário não estiver autorizado", async () => {
      const { petPass, attacker } = await loadFixture(registerPetFixture);

      await expect(
        petPass
          .connect(attacker)
          .addVaccination(
            1,
            "V10",
            "ipfs://vaccination-metadata-cid",
            recordHash
          )
      ).to.be.revertedWithCustomError(
        petPass,
        "NotAuthorizedVeterinarian"
      );
    });

    it("deve reverter quando o veterinário tiver sido revogado", async () => {
      const { petPass, owner, veterinarian } = await loadFixture(
        registerPetFixture
      );

      await petPass
        .connect(owner)
        .revokeVeterinarian(veterinarian.address);

      await expect(
        petPass
          .connect(veterinarian)
          .addVaccination(
            1,
            "V10",
            "ipfs://vaccination-metadata-cid",
            recordHash
          )
      ).to.be.revertedWithCustomError(
        petPass,
        "NotAuthorizedVeterinarian"
      );
    });

    it("deve reverter quando o pet não existir", async () => {
      const { petPass, veterinarian } = await loadFixture(registerPetFixture);

      await expect(
        petPass
          .connect(veterinarian)
          .addVaccination(
            999,
            "V10",
            "ipfs://vaccination-metadata-cid",
            recordHash
          )
      ).to.be.revertedWithCustomError(petPass, "PetNotFound");
    });

    it("deve reverter quando o nome da vacina for vazio", async () => {
      const { petPass, veterinarian } = await loadFixture(registerPetFixture);

      await expect(
        petPass
          .connect(veterinarian)
          .addVaccination(
            1,
            "",
            "ipfs://vaccination-metadata-cid",
            recordHash
          )
      ).to.be.revertedWithCustomError(petPass, "EmptyVaccineName");
    });

    it("deve reverter quando o CID dos metadados for vazio", async () => {
      const { petPass, veterinarian } = await loadFixture(registerPetFixture);

      await expect(
        petPass
          .connect(veterinarian)
          .addVaccination(1, "V10", "", recordHash)
      ).to.be.revertedWithCustomError(petPass, "EmptyMetadataCID");
    });

    it("deve reverter quando o hash do registro for zero", async () => {
      const { petPass, veterinarian } = await loadFixture(registerPetFixture);

      await expect(
        petPass
          .connect(veterinarian)
          .addVaccination(
            1,
            "V10",
            "ipfs://vaccination-metadata-cid",
            ethers.ZeroHash
          )
      ).to.be.revertedWithCustomError(petPass, "EmptyRecordHash");
    });
  });

  describe("updatePetMetadata", () => {
    it("deve permitir que o tutor atual atualize os metadados do pet", async () => {
      const { petPass, tutor } = await loadFixture(registerPetFixture);

      await expect(
        petPass
          .connect(tutor)
          .updatePetMetadata(1, "ipfs://updated-metadata-cid")
      )
        .to.emit(petPass, "PetMetadataUpdated")
        .withArgs(1, "ipfs://updated-metadata-cid", tutor.address);

      const pet = await petPass.getPet(1);
      expect(pet.metadataCID).to.equal("ipfs://updated-metadata-cid");
    });

    it("deve reverter quando um endereço que não é o tutor tentar atualizar os metadados", async () => {
      const { petPass, attacker } = await loadFixture(registerPetFixture);

      await expect(
        petPass
          .connect(attacker)
          .updatePetMetadata(1, "ipfs://malicious-metadata-cid")
      ).to.be.revertedWithCustomError(petPass, "NotPetOwner");
    });

    it("deve reverter quando o CID dos metadados for vazio", async () => {
      const { petPass, tutor } = await loadFixture(registerPetFixture);

      await expect(
        petPass.connect(tutor).updatePetMetadata(1, "")
      ).to.be.revertedWithCustomError(petPass, "EmptyMetadataCID");
    });

    it("deve reverter quando o pet não existir", async () => {
      const { petPass, tutor } = await loadFixture(registerPetFixture);

      await expect(
        petPass.connect(tutor).updatePetMetadata(999, "ipfs://metadata-cid")
      ).to.be.reverted;
    });
  });

  describe("getVaccinationIds", () => {
    it("deve reverter quando o pet não existir", async () => {
      const { petPass } = await loadFixture(deployPetPassFixture);

      await expect(
        petPass.getVaccinationIds(999)
      ).to.be.revertedWithCustomError(petPass, "PetNotFound");
    });

    it("deve retornar uma lista vazia para um pet sem vacinas", async () => {
      const { petPass, tutor } = await loadFixture(deployPetPassFixture);

      await petPass
        .connect(tutor)
        .registerPet("Rex", "Cão", "ipfs://pet-metadata-cid");

      const vaccinationIds = await petPass.getVaccinationIds(1);

      expect(vaccinationIds.length).to.equal(0);
    });
  });

  describe("getVaccination", () => {
    it("deve retornar os dados de uma vacinação registrada", async () => {
      const { petPass, veterinarian } = await loadFixture(registerPetFixture);

      const recordHash = ethers.id("registro-vacinal-rex-v10");

      await petPass
        .connect(veterinarian)
        .addVaccination(
          1,
          "V10",
          "ipfs://vaccination-metadata-cid",
          recordHash
        );

      const vaccination = await petPass.getVaccination(1);

      expect(vaccination.petId).to.equal(1);
      expect(vaccination.veterinarian).to.equal(veterinarian.address);
      expect(vaccination.vaccineName).to.equal("V10");
      expect(vaccination.recordHash).to.equal(recordHash);
    });
  });

  describe("isRecordHashValid", () => {
    it("deve retornar true quando o hash informado for igual ao hash registrado", async () => {
      const { petPass, veterinarian } = await loadFixture(registerPetFixture);

      const recordHash = ethers.id("registro-vacinal-rex-v10");

      await petPass
        .connect(veterinarian)
        .addVaccination(
          1,
          "V10",
          "ipfs://vaccination-metadata-cid",
          recordHash
        );

      expect(
        await petPass.isRecordHashValid(1, recordHash)
      ).to.equal(true);
    });

    it("deve retornar false quando o hash informado for diferente do hash registrado", async () => {
      const { petPass, veterinarian } = await loadFixture(registerPetFixture);

      const recordHash = ethers.id("registro-vacinal-rex-v10");
      const invalidHash = ethers.id("conteudo-alterado");

      await petPass
        .connect(veterinarian)
        .addVaccination(
          1,
          "V10",
          "ipfs://vaccination-metadata-cid",
          recordHash
        );

      expect(
        await petPass.isRecordHashValid(1, invalidHash)
      ).to.equal(false);
    });
  });

  describe("Pet ownership transfer", () => {
    it("deve atualizar o tutor atual quando o NFT do pet for transferido", async () => {
      const { petPass, tutor, attacker } = await loadFixture(
        registerPetFixture
      );

      await petPass
        .connect(tutor)
        .transferFrom(tutor.address, attacker.address, 1);

      const pet = await petPass.getPet(1);

      expect(await petPass.ownerOf(1)).to.equal(attacker.address);
      expect(pet.currentTutor).to.equal(attacker.address);
    });

    it("deve impedir que o tutor anterior atualize os metadados após transferir o NFT", async () => {
      const { petPass, tutor, attacker } = await loadFixture(
        registerPetFixture
      );

      await petPass
        .connect(tutor)
        .transferFrom(tutor.address, attacker.address, 1);

      await expect(
        petPass
          .connect(tutor)
          .updatePetMetadata(1, "ipfs://old-tutor-metadata-cid")
      ).to.be.revertedWithCustomError(petPass, "NotPetOwner");
    });
  });

  describe("Counters", () => {
    it("deve contar corretamente pets e vacinações", async () => {
      const { petPass, owner, tutor, veterinarian } = await loadFixture(
        deployPetPassFixture
      );

      await petPass
        .connect(tutor)
        .registerPet("Rex", "Cão", "ipfs://rex-metadata-cid");

      await petPass
        .connect(tutor)
        .registerPet("Mia", "Gato", "ipfs://mia-metadata-cid");

      await petPass
        .connect(owner)
        .authorizeVeterinarian(veterinarian.address);

      await petPass
        .connect(veterinarian)
        .addVaccination(
          1,
          "V10",
          "ipfs://v10-metadata-cid",
          ethers.id("v10-record")
        );

      await petPass
        .connect(veterinarian)
        .addVaccination(
          2,
          "V4",
          "ipfs://v4-metadata-cid",
          ethers.id("v4-record")
        );

      expect(await petPass.totalPets()).to.equal(2);
      expect(await petPass.totalVaccinations()).to.equal(2);
    });
  });
});
