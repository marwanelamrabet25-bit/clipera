import "server-only";
export const aiConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY);
export const voiceConfigured = () => Boolean(process.env.DEEPGRAM_API_KEY);
