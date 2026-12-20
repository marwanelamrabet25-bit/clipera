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
  beforeEach(async () => {
    vi.stubEnv("OVERPASS_URL", "https://overpass.test/api/interpreter");
    (await import("@/server/providers/overpass")).resetOverpassCooldowns();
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

  it("bascule sur l'instance suivante et met de côté celle qui est en panne", async () => {
    vi.stubEnv("OVERPASS_URL", "https://a.test/api/interpreter, https://b.test/api/interpreter");
    const fetchMock = vi.fn().mockImplementation(async (url: string) =>
      url.startsWith("https://a.test") ? new Response("down", { status: 502 }) : json({ elements: [] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { runOverpass, orderedOverpassEndpoints } = await import("@/server/providers/overpass");
    const first = await runOverpass("q", { timeoutMs: 1000 });
    expect(first.endpoint).toBe("https://b.test/api/interpreter");
    expect(fetchMock.mock.calls.map((c) => String(c[0]).slice(8, 9))).toEqual(["a", "a", "b"]);
    // L'instance en panne passe en dernier recours : l'appel suivant va directement sur b.
    expect(orderedOverpassEndpoints()).toEqual(["https://b.test/api/interpreter", "https://a.test/api/interpreter"]);
    fetchMock.mockClear();
    await runOverpass("q", { timeoutMs: 1000 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/^https:\/\/b\.test/);
  }, 15000);

  it("zone trop dense (remarque d'erreur) : pas de bascule, l'étape sera reprise", async () => {
    vi.stubEnv("OVERPASS_URL", "https://a.test/api/interpreter, https://b.test/api/interpreter");
    const fetchMock = vi.fn().mockResolvedValue(json({ elements: [], remark: "runtime error: Query timed out in \"query\" at line 3" }));
    vi.stubGlobal("fetch", fetchMock);
    const { runOverpass, orderedOverpassEndpoints } = await import("@/server/providers/overpass");
    const err = await runOverpass("q", { timeoutMs: 1000 }).catch((e) => e);
    expect(err.kind).toBe("unavailable");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(orderedOverpassEndpoints()[0]).toBe("https://a.test/api/interpreter");
  });

  it("instances par défaut : jamais overpass-api.de", async () => {
    vi.unstubAllEnvs();
    const { overpassEndpoints } = await import("@/server/providers/overpass");
    expect(overpassEndpoints().length).toBeGreaterThanOrEqual(2);
    expect(overpassEndpoints().join(" ")).not.toMatch(/overpass-api\.de/);
  });
});
