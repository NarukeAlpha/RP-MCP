import { readServerConfig } from "./config.js";
import { startServer } from "./server.js";

async function main() {
  const config = readServerConfig();
  const server = await startServer(config);

  process.on("SIGINT", async () => {
    await server.close();
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    await server.close();
    process.exit(0);
  });
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
