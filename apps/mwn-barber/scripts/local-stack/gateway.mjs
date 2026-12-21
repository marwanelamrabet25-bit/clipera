// Passerelle locale qui imite l'API Supabase pour le développement et les tests sans Docker :
//   /rest/v1/*  → PostgREST      /auth/v1/* → Supabase Auth (GoTrue)
// Elle convertit les clés « sb_publishable_… » et « sb_secret_… » en jetons anon / service_role,
// comme le fait la passerelle de Supabase. À n'utiliser qu'en local.
import http from "node:http";
import { createHmac } from "node:crypto";

const PORT = Number(process.env.GATEWAY_PORT ?? 54321);
const REST = process.env.REST_URL ?? "http://127.0.0.1:54331";
const AUTH = process.env.AUTH_URL ?? "http://127.0.0.1:54332";
const SECRET = process.env.LOCAL_JWT_SECRET;
const PUBLISHABLE = process.env.LOCAL_PUBLISHABLE_KEY;
const SERVICE = process.env.LOCAL_SECRET_KEY;
if (!SECRET || !PUBLISHABLE || !SERVICE) throw new Error("LOCAL_JWT_SECRET, LOCAL_PUBLISHABLE_KEY et LOCAL_SECRET_KEY sont requis");

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function sign(role) {
  const head = b64({ alg: "HS256", typ: "JWT" });
  const body = b64({ iss: "supabase-local", role, iat: Math.floor(Date.now() / 1000) - 10, exp: Math.floor(Date.now() / 1000) + 3600 * 24 });
  const sig = createHmac("sha256", SECRET).update(`${head}.${body}`).digest("base64url");
  return `${head}.${body}.${sig}`;
}

function roleFor(key) {
  if (key === PUBLISHABLE) return "anon";
  if (key === SERVICE) return "service_role";
  return null;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://local");
  const target = url.pathname.startsWith("/rest/v1") ? REST + url.pathname.slice(8) : url.pathname.startsWith("/auth/v1") ? AUTH + url.pathname.slice(8) : null;
  if (!target) {
    res.writeHead(404, { "content-type": "application/json" }).end('{"message":"not found"}');
    return;
  }
  const headers = { ...req.headers };
  delete headers.host;
  const apikey = headers.apikey;
  const apiRole = roleFor(Array.isArray(apikey) ? apikey[0] : apikey);
  if (!apiRole) {
    res.writeHead(401, { "content-type": "application/json" }).end('{"message":"Invalid API key"}');
    return;
  }
  const bearer = (headers.authorization ?? "").replace(/^Bearer\s+/i, "");
  const bearerRole = roleFor(bearer);
  if (!bearer || bearerRole) headers.authorization = `Bearer ${sign(bearerRole ?? apiRole)}`;

  const out = http.request(target + url.search, { method: req.method, headers }, (up) => {
    res.writeHead(up.statusCode ?? 502, up.headers);
    up.pipe(res);
  });
  out.on("error", (e) => {
    res.writeHead(502, { "content-type": "application/json" }).end(JSON.stringify({ message: e.message }));
  });
  req.pipe(out);
});
server.listen(PORT, "127.0.0.1", () => console.log(`[gateway] http://127.0.0.1:${PORT}`));
