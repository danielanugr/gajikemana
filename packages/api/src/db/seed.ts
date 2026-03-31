import { db } from "./index.js";
import { users, categories } from "./schema.js";
import { DEFAULT_CATEGORIES } from "@gajikemana/shared";
import bcrypt from "bcryptjs";

console.log("Seeding database...");

// Create a demo user
const [demoUser] = await db
  .insert(users)
  .values({
    email: "demo@gajikemana.app",
    passwordHash: await bcrypt.hash("Demo1234", 12),
    displayName: "Demo User",
    preferredLanguage: "id",
    themePreference: "system",
  })
  .returning();

if (!demoUser) {
  throw new Error("Failed to create demo user");
}

// Seed default categories for the demo user
await db.insert(categories).values(
  DEFAULT_CATEGORIES.map((cat) => ({
    userId: demoUser.id,
    name: cat.name,
    icon: cat.icon,
    color: cat.color,
    isDefault: true,
  })),
);

console.log(`Seeded demo user: ${demoUser.email}`);
console.log(`Seeded ${DEFAULT_CATEGORIES.length} default categories.`);
process.exit(0);
