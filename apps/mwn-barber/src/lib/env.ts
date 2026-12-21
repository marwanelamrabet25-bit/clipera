import "server-only";

/** Lecture centralisée des variables d'environnement côté serveur. */
function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Variable d'environnement manquante : ${name}`);
  return v;
}

export const env = {
  supabaseUrl: () => required("NEXT_PUBLIC_SUPABASE_URL"),
  supabasePublishableKey: () => required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
  supabaseSecretKey: () => {
    const key = required("SUPABASE_SECRET_KEY");
    if (key.startsWith("sb_publishable_")) throw new Error("SUPABASE_SECRET_KEY contient la clé publique au lieu de la clé secrète");
    return key;
  },
  siteUrl: () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  appSecret: () => {
    const s = required("APP_SECRET");
    if (s.length < 32) throw new Error("APP_SECRET doit contenir au moins 32 caractères");
    return s;
  },
  encryptionKey: () => required("APP_ENCRYPTION_KEY"),
  resendApiKey: () => process.env.RESEND_API_KEY || null,
  resendApiUrl: () => (process.env.RESEND_API_URL || "https://api.resend.com").replace(/\/$/, ""),
  emailFrom: () => process.env.EMAIL_FROM || null,
  emailReplyTo: () => process.env.EMAIL_REPLY_TO || null,
  adminNotificationEmail: () => process.env.ADMIN_NOTIFICATION_EMAIL || null,
  cronSecret: () => process.env.CRON_SECRET || null,
  geocoderUrl: () => process.env.GEOCODER_URL || "https://data.geopf.fr/geocodage/search",
};
