// Container-build input only. Never updates a workstation's deployment files.
import { writeFile } from "node:fs/promises";

if (process.env.TERRA_PUBLIC_MANIFEST_B64) {
  const manifest = JSON.parse(Buffer.from(process.env.TERRA_PUBLIC_MANIFEST_B64, "base64").toString("utf8"));
  const hash = /^0x[0-9a-fA-F]{64}$/;
  const address = /^(?!0x0{40}$)0x[0-9a-fA-F]{40}$/;
  if (String(manifest.chainId) !== "84532" || manifest.status !== "deployed"
    || !address.test(manifest.governor) || !address.test(manifest.registry)
    || !hash.test(manifest.governorCodeHash) || !hash.test(manifest.registryCodeHash)
    || !hash.test(manifest.transactionHash) || !/^[1-9][0-9]*$/.test(String(manifest.deploymentBlock))) {
    throw new Error("Only a previously verified Base Sepolia deployment is accepted by this build.");
  }
  const { governor, registry, governorCodeHash, registryCodeHash, transactionHash, deploymentBlock } = manifest;
  const publicManifest = { status: "deployed", network: "Base Sepolia", chainId: 84532, testnet: true,
    rpcUrl: "https://sepolia.base.org", explorerUrl: "https://sepolia.basescan.org",
    governor, registry, governorCodeHash, registryCodeHash, transactionHash, deploymentBlock: String(deploymentBlock) };
  await writeFile(new URL("../../web/lib/deployment.json", import.meta.url), JSON.stringify(publicManifest) + "\n", { flag: "wx" });
}
