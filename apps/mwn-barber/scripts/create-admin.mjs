// Crée (ou promeut) le compte administrateur de MWN BARBER.
//
//   pnpm admin:create prenom.nom@exemple.fr
//
// Le mot de passe est demandé de manière masquée (ou lu dans ADMIN_PASSWORD pour l'automatisation) ;
// il n'est jamais affiché ni enregistré ailleurs que dans Supabase Auth (haché).
// Requiert NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SECRET_KEY (fichier .env.local ou environnement).
import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import readline from "node:readline";

const root = path.resolve(import.meta.dirname, "..");
for (const f of [".env.local", ".env"]) {
  const p = path.join(root, f);
  if (!existsSync(p)) continue;
  for (const line of readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const email = (process.argv[2] ?? "").trim().toLowerCase();
const resetPassword = process.argv.includes("--reset-password");
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error("Usage : pnpm admin:create <email> [--reset-password]");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SECRET_KEY sont requis.");
  process.exit(1);
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => rl.output.write(s.startsWith(question) ? question : "");
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function password() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  const a = await askHidden("Mot de passe (12 caractères minimum) : ");
  const b = await askHidden("Confirmation : ");
  if (a !== b) throw new Error("Les deux saisies ne correspondent pas.");
  return a;
}

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUser() {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === email);
    if (u) return u;
    if (data.users.length < 200) return null;
  }
  return null;
}

try {
  let user = await findUser();
  if (!user || resetPassword) {
    const pwd = await password();
    if (pwd.length < 12) throw new Error("Mot de passe trop court (12 caractères minimum).");
    if (user) {
      const { error } = await db.auth.admin.updateUserById(user.id, { password: pwd });
      if (error) throw error;
      console.log("Mot de passe mis à jour.");
    } else {
      const { data, error } = await db.auth.admin.createUser({ email, password: pwd, email_confirm: true });
      if (error) throw error;
      user = data.user;
      console.log("Compte créé.");
    }
  }
  const { error } = await db.from("admins").upsert({ user_id: user.id }, { onConflict: "user_id" });
  if (error) throw error;
  console.log(`Accès administrateur actif pour ${email}.`);
} catch (e) {
  console.error("Échec :", e.message ?? e);
  process.exit(1);
}
