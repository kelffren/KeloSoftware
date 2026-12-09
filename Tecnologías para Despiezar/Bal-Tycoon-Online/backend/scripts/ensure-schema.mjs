// Creates the NEXUS schema + seed (docker/postgres/init.sql) on an EMPTY database.
// docker-compose runs init.sql via docker-entrypoint-initdb.d; managed Postgres
// (Render, etc.) has no such hook, so this runs before `node dist/index.js`.
// Idempotent: if the `users` table already exists it does nothing, so restarts
// and redeploys never wipe or duplicate data. Column/table upgrades after the
// first boot are still handled by migrate() in src/index.ts.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const here = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = process.env.SCHEMA_SQL_PATH
  ?? path.resolve(here, "../../docker/postgres/init.sql");

if (!process.env.DATABASE_URL) {
  console.error("❌ ensure-schema: DATABASE_URL is required");
  process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Free databases can take a few seconds to accept connections after a restart.
for (let attempt = 1; ; attempt++) {
  try { await client.connect(); break; }
  catch (err) {
    if (attempt >= 10) { console.error("❌ ensure-schema: cannot connect:", err.message); process.exit(1); }
    console.log(`⏳ ensure-schema: DB not ready (${err.message}), retry ${attempt}/10`);
    await sleep(3000);
  }
}

try {
  const { rows } = await client.query("SELECT to_regclass('public.users') AS t");
  if (rows[0].t) {
    console.log("✅ ensure-schema: schema already present, skipping");
  } else {
    const sql = fs.readFileSync(schemaPath, "utf8");
    console.log(`🛠  ensure-schema: empty database, applying ${path.basename(schemaPath)}`);
    await client.query("BEGIN");
    await client.query(sql);
    await client.query("COMMIT");
    console.log("✅ ensure-schema: schema + seed created");
  }
} catch (err) {
  try { await client.query("ROLLBACK"); } catch {}
  console.error("❌ ensure-schema failed:", err.message);
  process.exit(1);
} finally {
  await client.end();
}
