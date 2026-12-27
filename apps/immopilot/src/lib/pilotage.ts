import "server-only";
import { cache } from "react";
import { lireSession } from "./session";
/** Vrai pour les seuls comptes inscrits dans `platform_admins`. Cette table ne se remplit pas depuis l'application. */
export const estPilote = cache(async () => { const { db, uid } = await lireSession(); const { data, error } = await db.from("platform_admins").select("user_id").eq("user_id", uid).maybeSingle(); return !error && !!data; });
