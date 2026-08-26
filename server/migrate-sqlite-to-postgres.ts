import Database from "better-sqlite3";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set.");
}

const sqlite = new Database("data/transflixnam.db");

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

const client = await pool.connect();

try {
  await client.query("BEGIN");

  console.log("Starting migration...");

  const tables = [
    "users",
    "movies",
    "series",
    "seasons",
    "episodes",
    "watchlist",
    "favorites",
    "watch_history",
    "sessions",
  ];

  // Clear PostgreSQL tables first so this migration can be safely retried.
  await client.query(`
    TRUNCATE TABLE
      episodes,
      seasons,
      watchlist,
      favorites,
      watch_history,
      sessions,
      movies,
      series,
      users
    RESTART IDENTITY CASCADE
  `);

  for (const table of tables) {
    const rows = sqlite.prepare(`SELECT * FROM ${table}`).all() as Record<
      string,
      any
    >[];

    if (rows.length === 0) {
      console.log(`${table}: 0 rows`);
      continue;
    }

    const columns = Object.keys(rows[0]);

    for (const row of rows) {
      const values = columns.map((column) => row[column]);

      const placeholders = values.map(
        (_, index) => `$${index + 1}`
      );

      await client.query(
        `INSERT INTO ${table} (${columns.join(", ")})
         VALUES (${placeholders.join(", ")})`,
        values
      );
    }

    console.log(`${table}: ${rows.length} rows migrated`);
  }

  // Make PostgreSQL identity sequences continue after the imported IDs.
  for (const table of [
    "users",
    "movies",
    "series",
    "seasons",
    "episodes",
    "watchlist",
    "favorites",
    "watch_history",
  ]) {
    await client.query(`
      SELECT setval(
        pg_get_serial_sequence('${table}', 'id'),
        COALESCE((SELECT MAX(id) FROM ${table}), 1),
        true
      )
    `);
  }

  await client.query("COMMIT");

  console.log("");
  console.log("Migration completed successfully.");
} catch (error) {
  await client.query("ROLLBACK");
  console.error("Migration failed. PostgreSQL was rolled back.");
  console.error(error);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
  sqlite.close();
}
