
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TOTAL_NFTS = 10000;
const COLLECTION_NAME = "VOID PASS";
const DESCRIPTION = "VOID PASS - a digital identity from the void.";

const metadataDir = path.join(__dirname, "metadata");

fs.mkdirSync(metadataDir, { recursive: true });

for (let i = 1; i <= TOTAL_NFTS; i++) {
  const metadata = {
    name: `${COLLECTION_NAME} #${i}`,
    description: DESCRIPTION,
    image: "ipfs://bafybeia4cmpwdjytps7dp7bgmxwp3s5ztogajh5sbwidh45spgutj2q43m",
    attributes: [
      {
        trait_type: "Collection",
        value: "VOID PASS",
      },
      {
        trait_type: "Edition",
        value: i,
      },
    ],
  };

  fs.writeFileSync(
    path.join(metadataDir, `${i}.json`),
    JSON.stringify(metadata, null, 2)
  );
}

console.log(`Successfully generated ${TOTAL_NFTS} metadata files!`);


