import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.js";

type DbInstance = ReturnType<typeof drizzle<typeof schema>>;

let instance: DbInstance | null = null;

function getInstance(): DbInstance {
  if (!instance) {
    const connectionString = process.env["DATABASE_URL"];
    if (!connectionString) {
      throw new Error("DATABASE_URL environment variable is required");
    }
    const queryClient = postgres(connectionString, {
      max: 10,
      idle_timeout: 20,
      connect_timeout: 10,
    });
    instance = drizzle(queryClient, { schema });
  }
  return instance;
}

// Proxy defers connection until first query — safe to import in tests without DATABASE_URL
export const db: DbInstance = new Proxy({} as DbInstance, {
  get(_, prop) {
    return getInstance()[prop as keyof DbInstance];
  },
});

export type Db = DbInstance;
