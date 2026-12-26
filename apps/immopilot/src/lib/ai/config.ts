import "server-only";
/** Un nom de modèle avec « / » (mistral/mistral-large-3) passe par Vercel AI Gateway, dont le crédit mensuel est offert ; sinon, API Claude avec sa clé.
    Sur Vercel, l'identité du déploiement suffit : aucune clé à créer. */
export const aiVia = (): "claude" | "vercel" | null => process.env.IMMOPILOT_AI_MODEL?.includes("/") ? (process.env.AI_GATEWAY_API_KEY || process.env.VERCEL ? "vercel" : null) : process.env.ANTHROPIC_API_KEY ? "claude" : null;
export const aiConfigured = () => aiVia() !== null;
export const voiceConfigured = () => Boolean(process.env.DEEPGRAM_API_KEY);
