// Faux service Resend pour les tests locaux : enregistre les e-mails reçus, sans rien envoyer.
//   POST /emails                → { id }   (respecte l'en-tête Idempotency-Key)
//   GET  /__emails              → liste des e-mails reçus
//   POST /__fail?count=N&status=500 → les N prochains envois échouent
//   POST /__reset               → vide la liste
import http from "node:http";
import { randomUUID } from "node:crypto";

const PORT = Number(process.env.MOCK_RESEND_PORT ?? 54330);
let emails = [];
const seen = new Map();
let failures = { count: 0, status: 500 };

const json = (res, status, body) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://local");
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString("utf8");
    if (req.method === "GET" && url.pathname === "/__emails") return json(res, 200, emails);
    if (req.method === "POST" && url.pathname === "/__reset") {
      emails = [];
      seen.clear();
      failures = { count: 0, status: 500 };
      return json(res, 200, { ok: true });
    }
    if (req.method === "POST" && url.pathname === "/__fail") {
      failures = { count: Number(url.searchParams.get("count") ?? 1), status: Number(url.searchParams.get("status") ?? 500) };
      return json(res, 200, failures);
    }
    if (req.method === "POST" && url.pathname === "/emails") {
      if (!req.headers.authorization?.startsWith("Bearer ")) return json(res, 401, { name: "missing_api_key", message: "Missing API key" });
      if (failures.count > 0) {
        failures.count -= 1;
        return json(res, failures.status, { name: "internal_server_error", message: "Échec simulé" });
      }
      const key = req.headers["idempotency-key"];
      if (key && seen.has(key)) return json(res, 200, { id: seen.get(key) });
      const body = JSON.parse(raw || "{}");
      if (!body.from || !body.to || !body.subject) return json(res, 422, { name: "validation_error", message: "from, to et subject sont requis" });
      const id = randomUUID();
      if (key) seen.set(key, id);
      emails.push({ id, at: new Date().toISOString(), idempotencyKey: key ?? null, ...body });
      return json(res, 200, { id });
    }
    json(res, 404, { message: "not found" });
  })
  .listen(PORT, "127.0.0.1", () => console.log(`[mock-resend] http://127.0.0.1:${PORT}`));
