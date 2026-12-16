import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

// Pass the databaseUrl directly as a string parameter first, followed by the pool settings object
const poolConnection = mysql.createPool(
  databaseUrl +
    "?waitForConnections=true&connectionLimit=10&queueLimit=0&maxAllowedPacket=67108864&connectTimeout=20000",
);

export const db = drizzle(poolConnection);
