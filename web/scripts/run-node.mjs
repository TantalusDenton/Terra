import { fileURLToPath } from "node:url";
import { prepareClientConfig } from "./prepare-client-config.mjs";

const [command, ...args] = process.argv.slice(2);
if (!["build", "start"].includes(command)) throw new Error("Expected build or start.");
const cloudRun = process.env.TERRA_CLOUD_RUN === "1";
const port = Number(process.env.PORT ?? 8080);
if (cloudRun && (!Number.isInteger(port) || port < 1 || port > 65535))
  throw new Error("Invalid Cloud Run PORT.");
process.env.TERRA_WEB_RUNTIME = "node";
await prepareClientConfig();
const cli = new URL("../node_modules/vinext/dist/cli.js", import.meta.url);
process.argv = [process.execPath, fileURLToPath(cli), command,
  ...(command === "start" ? (cloudRun ? ["--hostname", "0.0.0.0", "--port", String(port)] : ["--hostname", "127.0.0.1"]) : []), ...args];
await import(cli.href);
