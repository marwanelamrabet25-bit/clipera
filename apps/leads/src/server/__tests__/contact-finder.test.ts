import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const create = vi.fn();
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    beta = { messages: { create } };
  },
}));
const rescore = vi.fn();
vi.mock("@/server/companies/audit", () => ({ rescoreCompany: (...a: unknown[]) => rescore(...a) }));

const company = { id: "c1", name: "Boulangerie Dupont", legal_name: "DUPONT SARL", siret: "12345678900011", address_line: "12 rue Haute", postal_code: "25290", city: "Ornans", naf_label: "Boulangerie", category_label: "Boulangerie", phone: null, email: null, commercial_opposition: false };

function fakeDb(opts: { blocked?: boolean; opposed?: boolean } = {}) {
  const upserts: Record<string, unknown>[] = [];
  const db = {
    upserts,
    from(table: string) {
      const q = {
        select: () => q,
        eq: () => q,
        limit: async () => ({ data: opts.blocked ? [{ id: "p1" }] : [] }),
        maybeSingle: async () => ({ data: table === "companies" ? { ...company, commercial_opposition: Boolean(opts.opposed) } : null }),
        upsert: async (row: Record<string, unknown>) => {
          upserts.push(row);
          return { error: null };
        },
      };
      return q;
    },
  };
  return db;
}

const usage = (n: number) => ({ input_tokens: 10, output_tokens: 10, server_tool_use: { web_search_requests: n } });

describe("recherche IA du téléphone", () => {
  beforeEach(() => {
    create.mockReset();
    rescore.mockReset();
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
    vi.stubEnv("AI_PROVIDER", "");
  });

  it("reprend un tour en pause, n'enregistre que le numéro cité, en « non vérifié » avec sa source", async () => {
    create
      .mockResolvedValueOnce({ model: "m", stop_reason: "pause_turn", usage: usage(2), content: [{ type: "server_tool_use", id: "s1", name: "web_search", input: { query: "Boulangerie Dupont Ornans" } }] })
      .mockResolvedValueOnce({
        model: "m",
        stop_reason: "end_turn",
        usage: usage(1),
        content: [
          { type: "text", text: "TÉLÉPHONE : " },
          { type: "text", text: "03 81 12 34 56", citations: [{ type: "web_search_result_location", url: "https://boulangerie-dupont.fr/contact", title: "Contact", cited_text: "Tél. 03 81 12 34 56", encrypted_index: "x" }] },
          { type: "text", text: "\nE-MAIL : aucun\nSITE : https://boulangerie-dupont.fr" },
          { type: "text", text: "\nAutre numéro supposé : 03 81 00 00 00" },
        ],
      });
    const { findContactWithAi } = await import("@/server/ai/contact-finder");
    const db = fakeDb();
    const r = await findContactWithAi(db as never, "c1");
    expect(create).toHaveBeenCalledTimes(2);
    const second = create.mock.calls[1]![0];
    expect(second.messages.at(-1)).toMatchObject({ role: "assistant" });
    expect(second.fallbacks).toBe("default");
    expect(second.tools[0]).toMatchObject({ type: "web_search_20250305", name: "web_search" });
    expect(r.phones.map((p) => p.value)).toEqual(["+33381123456"]);
    expect(r.website).toEqual({ url: "https://boulangerie-dupont.fr", sourceUrl: "https://boulangerie-dupont.fr/contact" });
    expect(r.searches).toBe(3);
    expect(db.upserts).toEqual([expect.objectContaining({ kind: "phone", value_normalized: "+33381123456", source: "web_search", status: "unverified", source_url: "https://boulangerie-dupont.fr/contact" })]);
    expect(rescore).toHaveBeenCalledWith(db, expect.objectContaining({ id: "c1" }), undefined, { phone: "+33381123456" });
  });

  it("refuse pour une entreprise marquée « Ne plus contacter »", async () => {
    const { findContactWithAi } = await import("@/server/ai/contact-finder");
    await expect(findContactWithAi(fakeDb({ blocked: true }) as never, "c1")).rejects.toMatchObject({ status: 409 });
    expect(create).not.toHaveBeenCalled();
  });

  it("explique la configuration si aucune clé n'est définie", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const { findContactWithAi } = await import("@/server/ai/contact-finder");
    await expect(findContactWithAi(fakeDb() as never, "c1")).rejects.toMatchObject({ code: "not_configured" });
  });
});
