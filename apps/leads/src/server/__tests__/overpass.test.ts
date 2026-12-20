import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const OSM3S_ERROR = `<?xml version="1.0" encoding="UTF-8"?><html><head><title>OSM3S Response</title></head><body>
<p><strong style="color:#FF0000">Error</strong>: runtime error: open64: 2 No such file or directory</p></body></html>`;

function html() {
  return new Response(OSM3S_ERROR, { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
}
function json(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
}

describe("runOverpass", () => {
  beforeEach(() => {
    vi.stubEnv("OVERPASS_URL", "https://overpass.test/api/interpreter");
    vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 50 });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("retente une page d'erreur OSM3S (statut 200) puis renvoie le JSON", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(html()).mockResolvedValueOnce(json({ elements: [{ type: "node", id: 1 }] }));
    vi.stubGlobal("fetch", fetchMock);
    const { runOverpass } = await import("@/server/providers/overpass");
    const { data } = await runOverpass("[out:json];node(1);out ids;", { timeoutMs: 1000 });
    expect(data.elements).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("classe la page d'erreur comme indisponibilité passagère (reprise possible), sans recopier son contenu", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => html()));
    const { runOverpass } = await import("@/server/providers/overpass");
    const err = await runOverpass("[out:json];node(1);out ids;", { timeoutMs: 1000, attemptsPerEndpoint: 2 }).catch((e) => e);
    expect(err.kind).toBe("unavailable");
    expect(err.retryable).toBe(true);
    expect(err.message).not.toMatch(/open64|No such file/);
  });

  it("n'insiste pas sur une requête refusée (400)", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("bad", { status: 400 }));
    vi.stubGlobal("fetch", fetchMock);
    const { runOverpass } = await import("@/server/providers/overpass");
    const err = await runOverpass("x", { timeoutMs: 1000 }).catch((e) => e);
    expect(err.kind).toBe("bad_request");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
