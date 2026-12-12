// Loads .env.local (or the file in ENV_FILE) before any other module reads process.env.
import { config } from "dotenv";

const file = process.env.ENV_FILE || ".env.local";
config({ path: file, quiet: true });
const url = process.env.DATABASE_URL?.trim();
console.log(url ? `Database: DATABASE_URL from ${file}` : "Database: the local development database (start `pnpm dev` first, it serves it)");
