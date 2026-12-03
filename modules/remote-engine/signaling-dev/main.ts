import { createBroker } from "./broker.ts";
import { listen } from "./server.ts";

const port = Number(process.env.KELO_REMOTE_SIGNAL_PORT ?? 8787);
const broker = createBroker({
  assertRealOwner: async (ownerKey) => ownerKey.length > 0 && process.env.KELO_REMOTE_ALLOW_REAL === "1",
});
const server = await listen(broker, { port, host: "127.0.0.1" });
console.log(`KELO Remote signal dev ${server.url}`);
