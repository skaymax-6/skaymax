import "dotenv/config";
import { invalidateProductCache } from "../src/features/catalog/queries";
import { getR2ConfigStatus, syncLocalProductImagesToR2 } from "../src/server/storage/r2";

async function main() {
  const status = getR2ConfigStatus();
  if (!status.configured) {
    console.error(
      `[R2 Sync] Missing configuration: ${status.missingKeys.join(", ")}. Fill R2_* vars in .env first.`
    );
    process.exit(1);
  }

  console.log(`[R2 Sync] Uploading local product images to bucket "${status.bucket}" (${status.publicUrl})...`);
  const result = await syncLocalProductImagesToR2();
  await invalidateProductCache();

  console.log(
    `[R2 Sync] Complete: uploaded=${result.uploadedCount}, skipped=${result.skippedCount}, scanned=${result.totalScanned}`
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("[R2 Sync] Failed:", err);
    process.exit(1);
  });
