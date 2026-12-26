import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  { rules: { "@next/next/no-img-element": "off" } }, // photos servies par liens signés de courte durée
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "public/sw.js", "src/lib/supabase/database.types.ts"]),
]);
