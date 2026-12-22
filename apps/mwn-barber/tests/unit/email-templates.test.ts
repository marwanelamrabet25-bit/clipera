import { describe, expect, it } from "vitest";
import { esc, renderEmail, stillRelevant, type EmailContext, type EmailTemplate } from "@/lib/email/templates";
import type { Booking } from "@/lib/types";

const booking: Booking = {
  id: "b1", reference: "MWN-TEST01", client_id: "c1", service_id: "s1", service_name: "Coupe homme", duration_minutes: 30,
  starts_at: "2027-01-12T09:00:00.000Z", ends_at: "2027-01-12T09:30:00.000Z",
  blocked_from: "2027-01-12T09:00:00.000Z", blocked_until: "2027-01-12T09:30:00.000Z",
  location_type: "salon", address_line: null, postal_code: null, city: null, distance_km: null,
  price_cents: 500, regular_price_cents: 1000, travel_fee_cents: 0, price_kind: "promo", promotion_label: "Offre de lancement",
  client_comment: null, internal_note: "note privée du barbier", status: "pending", source: "public",
  expires_at: null, accepted_at: null, confirmed_at: null, refused_at: null, refusal_reason: null,
  cancelled_at: null, cancel_reason: null, cancelled_by: null, completed_at: null,
  created_at: "2026-12-21T10:00:00.000Z", updated_at: "2026-12-21T10:00:00.000Z", anonymized_at: null,
  contact_email: null, contact_phone: null,
};
const SALON = "12 rue Privée, 25510 Pierrefontaine-les-Varans";
const ctx = (template: EmailTemplate, over: Partial<Booking> = {}, payload: Record<string, unknown> = {}): EmailContext => ({
  template,
  booking: { ...booking, ...over },
  client: { first_name: "Lucas", last_name: "Martin", email: "lucas@example.test", phone: "+33612345678" },
  settings: { business_name: "MWN BARBER", salon_address: SALON, public_location_label: "Pierrefontaine-les-Varans", client_cancel_cutoff_hours: 12 },
  payload,
  links: { admin: "https://ex.test/admin/reservations/b1", tracking: "https://ex.test/reservation/suivi?ref=X&t=Y", book: "https://ex.test/reserver", confirm: "https://ex.test/reservation/confirmation?token=T" },
});

describe("e-mails", () => {
  it("utilise les objets et boutons prévus", () => {
    const admin = renderEmail(ctx("admin_new_request"));
    expect(admin.subject).toBe("Nouvelle demande de réservation — MWN BARBER");
    expect(admin.html).toContain("Voir la réservation");
    expect(admin.html).toContain("https://ex.test/admin/reservations/b1");

    const accepted = renderEmail(ctx("accepted", { status: "accepted" }));
    expect(accepted.subject).toBe("Ta demande a été acceptée — MWN BARBER");
    expect(accepted.html).toContain("Confirmer mon rendez-vous");
    expect(accepted.html).toContain("https://ex.test/reservation/confirmation?token=T");

    expect(renderEmail(ctx("confirmed", { status: "confirmed" })).subject).toBe("Rendez-vous confirmé — MWN BARBER");
    expect(renderEmail(ctx("refused", { status: "refused" })).subject).toBe("Mise à jour de ta demande — MWN BARBER");
    expect(renderEmail(ctx("cancelled", { status: "cancelled" }, { by: "admin" })).subject).toBe("Rendez-vous annulé — MWN BARBER");
  });

  it("n'utilise jamais une variante du nom", () => {
    const all: EmailTemplate[] = ["admin_new_request", "admin_client_cancelled", "request_received", "accepted", "confirmed", "refused", "cancelled", "modified", "expired", "reminder"];
    for (const t of all) {
      const r = renderEmail(ctx(t, { status: t === "confirmed" || t === "reminder" ? "confirmed" : "pending" }, { before: { starts_at: booking.starts_at } }));
      expect(`${r.subject}${r.html}${r.text}`).not.toMatch(/MWN (BARBER )?OS/);
    }
  });

  it("montre l'heure de Paris et le prix historique de la réservation", () => {
    const r = renderEmail(ctx("request_received"));
    expect(r.text).toContain("10h00");
    expect(r.text).toContain("5 €");
    expect(r.text).toContain("au lieu de 10 €");
  });

  it("ne révèle l'adresse du salon qu'après la confirmation définitive", () => {
    for (const t of ["request_received", "accepted", "refused", "expired"] as const) {
      const r = renderEmail(ctx(t, { status: t === "accepted" ? "accepted" : t === "request_received" ? "pending" : t }));
      expect(r.text, t).not.toContain(SALON);
      expect(r.html, t).not.toContain(esc(SALON));
    }
    expect(renderEmail(ctx("confirmed", { status: "confirmed" })).text).toContain(SALON);
    expect(renderEmail(ctx("reminder", { status: "confirmed" })).text).toContain(SALON);
    expect(renderEmail(ctx("modified", { status: "accepted" }, { before: { starts_at: booking.starts_at } })).text).not.toContain(SALON);
  });

  it("n'envoie jamais la note interne au client", () => {
    for (const t of ["request_received", "accepted", "confirmed", "refused", "cancelled", "modified"] as const) {
      const r = renderEmail(ctx(t, { status: t === "confirmed" ? "confirmed" : "pending" }, { before: { starts_at: booking.starts_at } }));
      expect(r.html + r.text).not.toContain("note privée");
    }
  });

  it("échappe tout ce que le client a saisi", () => {
    const r = renderEmail({
      ...ctx("admin_new_request", { client_comment: '<img src=x onerror="alert(1)">' }),
      client: { first_name: "<script>x</script>", last_name: "O'Neil", email: "a@b.test", phone: null },
    });
    expect(r.html).not.toContain("<script>");
    expect(r.html).not.toContain("<img src=x");
    expect(r.html).toContain("&lt;script&gt;");
    expect(esc(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  });

  it("joint un fichier calendrier uniquement aux rendez-vous confirmés", () => {
    expect(renderEmail(ctx("confirmed", { status: "confirmed" })).attachIcs).toBe(true);
    expect(renderEmail(ctx("accepted", { status: "accepted" })).attachIcs).toBe(false);
    expect(renderEmail(ctx("request_received")).attachIcs).toBe(false);
  });

  it("n'envoie plus un e-mail devenu sans objet", () => {
    const b = (status: Booking["status"]) => ({ ...booking, status });
    expect(stillRelevant("accepted", b("accepted"))).toBe(true);
    expect(stillRelevant("accepted", b("cancelled"))).toBe(false);
    expect(stillRelevant("admin_new_request", b("refused"))).toBe(false);
    expect(stillRelevant("reminder", b("confirmed"), new Date("2027-01-11T09:00:00Z"))).toBe(true);
    expect(stillRelevant("reminder", b("confirmed"), new Date("2027-01-12T10:00:00Z"))).toBe(false);
    expect(stillRelevant("cancelled", b("cancelled"))).toBe(true);
  });
});
