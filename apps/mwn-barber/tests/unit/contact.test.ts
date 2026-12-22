import { describe, expect, it } from "vitest";
import { bookingEmail, bookingPhone } from "@/lib/contact";

describe("coordonnées d'une réservation", () => {
  const client = { email: "fiche@example.test", phone: "+33612345678" };

  it("utilise la fiche client quand rien d'autre n'a été saisi", () => {
    const b = { contact_email: null, contact_phone: null, client };
    expect(bookingEmail(b)).toBe("fiche@example.test");
    expect(bookingPhone(b)).toBe("+33612345678");
  });

  it("donne la priorité aux coordonnées saisies pour la demande", () => {
    const b = { contact_email: "nouvelle@example.test", contact_phone: "+33611112222", client };
    expect(bookingEmail(b)).toBe("nouvelle@example.test");
    expect(bookingPhone(b)).toBe("+33611112222");
  });

  it("client effacé : plus aucune coordonnée", () => {
    expect(bookingEmail({ contact_email: null, contact_phone: null, client: null })).toBeNull();
    expect(bookingPhone({ contact_email: null, contact_phone: null, client: null })).toBeNull();
  });
});
