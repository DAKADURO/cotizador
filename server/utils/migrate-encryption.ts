import { migrateUnencryptedSecrets } from "../services/twoFactor";
import logger from "./logger";

const log = logger.child({ module: "migrate-encryption" });

async function main() {
  log.info("Starting 2FA encryption migration...");

  try {
    const result = await migrateUnencryptedSecrets();
    log.info(
      { migrated: result.migrated, total: result.total },
      "Migration completed"
    );

    if (result.migrated > 0) {
      log.info(`${result.migrated} of ${result.total} users migrated to encrypted 2FA secrets`);
    } else if (result.total === 0) {
      log.info("No users with 2FA enabled found");
    } else {
      log.info("All users already have encrypted 2FA secrets");
    }
  } catch (error) {
    log.error({ err: error }, "Migration failed");
    process.exit(1);
  }

  process.exit(0);
}

main();
