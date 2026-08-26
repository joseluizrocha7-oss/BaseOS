import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// Sem essa checagem o app sobe com uma string de conexao falsa e so quebra
// na primeira consulta, o que esconde erro de configuracao no deploy.
const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL nao definida. Copie .env.example para .env.local e preencha."
  );
}

const sql = neon(url);

export const db = drizzle(sql, { schema });
