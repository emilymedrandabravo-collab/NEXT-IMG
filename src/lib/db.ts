import postgres from "postgres";

const globalForPostgres = globalThis as typeof globalThis & {
  gallerySql?: ReturnType<typeof postgres>;
};

export function getDatabase() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "Falta DATABASE_URL. Configura la conexión PostgreSQL en .env.local."
    );
  }

  if (!globalForPostgres.gallerySql) {
    globalForPostgres.gallerySql = postgres(connectionString, {
      ssl: "require",
      prepare: false,
      max: 5,
      connect_timeout: 10,
    });
  }

  return globalForPostgres.gallerySql;
}