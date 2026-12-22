import { Kysely, PostgresDialect } from "kysely";
import pg from "pg";
import type { DB } from "./tipos";

// `date` de Postgres como 'YYYY-MM-DD': si pg lo pasa a Date, se corre un día por la zona horaria.
pg.types.setTypeParser(1082, (v) => v);

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

export const db = new Kysely<DB>({ dialect: new PostgresDialect({ pool }) });
