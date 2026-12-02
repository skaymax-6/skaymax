import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgresql://skaymax:skaymax_dev_password@127.0.0.1:5432/skaymax",
  },
  verbose: true,
  strict: true,
});
