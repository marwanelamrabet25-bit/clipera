import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  { rules: { "@next/next/no-img-element": "off", "@next/next/no-location-assign-relative-destination": "off", "@typescript-eslint/no-unused-vars": ["warn", { varsIgnorePattern: "^_", argsIgnorePattern: "^_" }] } }, // photos servies par liens signés ; rechargement complet voulu à la déconnexion et pour les téléchargements
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "public/sw.js", "src/lib/supabase/database.types.ts"]),
]);
