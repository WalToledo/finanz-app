import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { pool } from "@/lib/db";

const mailPermitido = (mail: string) =>
  !!process.env.ALLOWED_EMAIL &&
  mail.trim().toLowerCase() === process.env.ALLOWED_EMAIL.trim().toLowerCase();

export const auth = betterAuth({
  database: pool,
  advanced: { database: { generateId: "uuid" } },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (!mailPermitido(user.email)) {
            // El code viaja como ?error= al volver a /login.
            throw new APIError("FORBIDDEN", { code: "mail_sin_acceso", message: "Este mail no tiene acceso." });
          }
          return { data: user };
        },
        // Primer login: carga cuentas, categorías, personas, saldos iniciales y la meta.
        after: async (user) => {
          await pool.query("select sembrar($1)", [user.id]);
        },
      },
    },
  },
});
