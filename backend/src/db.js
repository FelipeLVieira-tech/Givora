const { Pool } = require("pg");
require("dotenv").config();

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Defina DATABASE_URL no arquivo .env");
  process.exit(1);
}

const useSsl =
  connectionString.includes("supabase") ||
  process.env.PGSSLMODE === "require";

const pool = new Pool({
  connectionString,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
});

module.exports = { pool };
