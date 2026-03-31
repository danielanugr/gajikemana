import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db } from "./index.js";

console.log("Running database migrations...");

await migrate(db, { migrationsFolder: "./drizzle/migrations" });

console.log("Migrations complete.");
process.exit(0);
