import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const PetPassModule = buildModule("PetPassModule", (m) => {
  const petPass = m.contract("PetPass");

  return { petPass };
});

export default PetPassModule;