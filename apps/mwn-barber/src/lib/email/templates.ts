import { dateTimeLong, dayLong, duration, euros, hour } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import type { Booking, Settings } from "@/lib/types";

export type EmailTemplate =
  | "admin_new_request"
  | "admin_client_cancelled"
  | "request_received"
  | "accepted"
  | "confirmed"
  | "refused"
  | "cancelled"
  | "modified"
  | "expired"
  | "reminder";

export type EmailContext = {
  template: EmailTemplate;
  booking: Booking;
  client: { first_name: string; last_name: string; email: string | null; phone: string | null } | null;
  settings: Pick<Settings, "business_name" | "salon_address" | "public_location_label" | "client_cancel_cutoff_hours">;
  payload: Record<string, unknown>;
  links: { admin: string; tracking: string; book: string; confirm?: string };
  logoUrl?: string | null;
};

export type RenderedEmail = { subject: string; html: string; text: string; attachIcs: boolean };

const BRAND = "MWN BARBER";

export function esc(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type Row = [string, string];

function priceText(b: Booking): string {
  const total = b.price_cents + b.travel_fee_cents;
  const parts = [euros(total)];
  if (b.price_kind === "promo" && b.regular_price_cents > b.price_cents) parts.push(`(${b.promotion_label ?? "offre"}, au lieu de ${euros(b.regular_price_cents + b.travel_fee_cents)})`);
  if (b.travel_fee_cents > 0) parts.push(`dont ${euros(b.travel_fee_cents)} de déplacement`);
  return parts.join(" ");
}

function homeAddress(b: Booking): string {
  return [b.address_line, [b.postal_code, b.city].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}

/** Lieu tel qu'il peut être communiqué au client selon l'étape (l'adresse du salon seulement après confirmation). */
function placeForClient(ctx: EmailContext, revealSalon: boolean): string {
  const b = ctx.booking;
  if (b.location_type === "home") return `À domicile — ${homeAddress(b)}`;
  if (revealSalon && ctx.settings.salon_address) return `Chez ${BRAND} — ${ctx.settings.salon_address}`;
  return `Chez ${BRAND} — ${ctx.settings.public_location_label}`;
}

function recap(ctx: EmailContext, revealSalon: boolean): Row[] {
  const b = ctx.booking;
  return [
    ["Date", dayLong(b.starts_at)],
    ["Heure", `${hour(b.starts_at)} (${duration(b.duration_minutes)})`],
    ["Prestation", b.service_name],
    ["Prix", priceText(b)],
    ["Lieu", placeForClient(ctx, revealSalon)],
    ["Référence", b.reference],
  ];
}

function layout(opts: { preheader: string; title: string; intro: string[]; rows?: Row[]; button?: { label: string; href: string }; after?: string[]; logoUrl?: string | null }): { html: string; text: string } {
  const rows = opts.rows ?? [];
  const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${esc(opts.title)}</title></head>
<body style="margin:0;padding:0;background:#f2f2ef;-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(opts.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f2ef;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e4e4e0;border-radius:10px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111113;">
<tr><td style="background:#0a0a0b;padding:22px 28px;">
${opts.logoUrl
    ? `<img src="${esc(opts.logoUrl)}" alt="${BRAND}" height="32" style="display:block;height:32px;width:auto;border:0;">`
    : `<span style="font-size:15px;font-weight:700;letter-spacing:3px;color:#f3f3f0;">${BRAND}</span>`}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:10px;"><tr><td width="8" height="2" style="background:#e5484d;font-size:0;line-height:0;">&nbsp;</td><td width="8" height="2" style="background:#f3f3f0;font-size:0;line-height:0;">&nbsp;</td><td width="8" height="2" style="background:#4a83f7;font-size:0;line-height:0;">&nbsp;</td></tr></table>
</td></tr>
<tr><td style="padding:28px 28px 8px;">
<h1 style="margin:0 0 14px;font-size:20px;line-height:1.3;font-weight:650;color:#0a0a0b;">${esc(opts.title)}</h1>
${opts.intro.map((p) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.55;color:#2a2a2e;">${p}</p>`).join("\n")}
</td></tr>
${rows.length ? `<tr><td style="padding:8px 28px 4px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #ececea;">
${rows.map(([k, v]) => `<tr><td style="padding:10px 12px 10px 0;border-bottom:1px solid #ececea;font-size:13px;color:#6b6b72;width:110px;vertical-align:top;">${esc(k)}</td><td style="padding:10px 0;border-bottom:1px solid #ececea;font-size:14px;color:#111113;vertical-align:top;">${esc(v)}</td></tr>`).join("\n")}
</table></td></tr>` : ""}
${opts.button ? `<tr><td style="padding:22px 28px 6px;"><a href="${esc(opts.button.href)}" style="display:inline-block;background:#0a0a0b;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:13px 22px;border-radius:7px;">${esc(opts.button.label)}</a>
<p style="margin:12px 0 0;font-size:12px;line-height:1.5;color:#8a8a90;">Si le bouton ne fonctionne pas, copie ce lien :<br><a href="${esc(opts.button.href)}" style="color:#4a4a52;word-break:break-all;">${esc(opts.button.href)}</a></p></td></tr>` : ""}
${(opts.after ?? []).length ? `<tr><td style="padding:14px 28px 0;">${opts.after!.map((p) => `<p style="margin:0 0 10px;font-size:14px;line-height:1.55;color:#4a4a52;">${p}</p>`).join("\n")}</td></tr>` : ""}
<tr><td style="padding:24px 28px 26px;"><p style="margin:0;font-size:12px;color:#8a8a90;">${BRAND} · Coupes homme · Pierrefontaine-les-Varans (Doubs)</p></td></tr>
</table></td></tr></table></body></html>`;

  const strip = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const text = [
    BRAND,
    "",
    opts.title,
    "",
    ...opts.intro.map(strip),
    ...(rows.length ? ["", ...rows.map(([k, v]) => `${k} : ${v}`)] : []),
    ...(opts.button ? ["", `${opts.button.label} : ${opts.button.href}`] : []),
    ...(opts.after?.length ? ["", ...opts.after.map(strip)] : []),
    "",
    `${BRAND} · Pierrefontaine-les-Varans`,
  ].join("\n");
  return { html, text };
}

const CHANGE_LABEL: Record<string, string> = {
  starts_at: "Horaire",
  duration_minutes: "Durée",
  service: "Prestation",
  location: "Lieu",
  price: "Prix",
};

function describeChange(c: { field: string; before?: unknown; after?: unknown }): string | null {
  const label = CHANGE_LABEL[c.field];
  if (!label) return null;
  const fmt = (v: unknown) => {
    if (c.field === "starts_at") return dateTimeLong(String(v));
    if (c.field === "duration_minutes") return duration(Number(v));
    if (c.field === "price") return euros(Number(v));
    if (c.field === "location") {
      const l = v as { type?: string; address?: string };
      return l?.type === "home" ? `À domicile — ${l.address}` : `Chez ${BRAND}`;
    }
    return String(v ?? "");
  };
  return `${label} : ${fmt(c.before)} → ${fmt(c.after)}`;
}

export function renderEmail(ctx: EmailContext): RenderedEmail {
  const b = ctx.booking;
  const first = esc(ctx.client?.first_name ?? "");
  const hello = first ? `Bonjour ${first},` : "Bonjour,";
  const when = `${dayLong(b.starts_at).toLowerCase()} à ${hour(b.starts_at)}`;
  const logoUrl = ctx.logoUrl;

  switch (ctx.template) {
    case "admin_new_request": {
      const c = ctx.client;
      const rows: Row[] = [
        ["Client", c ? `${c.first_name} ${c.last_name}` : "—"],
        ["Téléphone", formatPhone(c?.phone) || "—"],
        ["E-mail", c?.email ?? "—"],
        ["Date", dayLong(b.starts_at)],
        ["Heure", `${hour(b.starts_at)} (${duration(b.duration_minutes)})`],
        ["Tarif", priceText(b)],
        ["Lieu", b.location_type === "home" ? "À domicile" : `Chez ${BRAND}`],
      ];
      if (b.location_type === "home") {
        rows.push(["Adresse", homeAddress(b)]);
        if (b.distance_km != null) rows.push(["Distance", `${String(b.distance_km).replace(".", ",")} km à vol d'oiseau`]);
      }
      if (b.client_comment) rows.push(["Commentaire", b.client_comment]);
      const { html, text } = layout({
        preheader: `${c?.first_name ?? "Un client"} · ${when}`,
        title: "Nouvelle demande de réservation",
        intro: [`Une demande attend ta réponse pour le <strong>${esc(when)}</strong>.`],
        rows,
        button: { label: "Voir la réservation", href: ctx.links.admin },
        logoUrl,
      });
      return { subject: `Nouvelle demande de réservation — ${BRAND}`, html, text, attachIcs: false };
    }

    case "admin_client_cancelled": {
      const c = ctx.client;
      const { html, text } = layout({
        preheader: `${c?.first_name ?? "Un client"} a annulé`,
        title: "Annulation d'un client",
        intro: [`${esc(c ? `${c.first_name} ${c.last_name}` : "Un client")} a annulé son rendez-vous du <strong>${esc(when)}</strong>. Le créneau est de nouveau libre.`],
        button: { label: "Voir la réservation", href: ctx.links.admin },
        logoUrl,
      });
      return { subject: `Annulation d'un client — ${BRAND}`, html, text, attachIcs: false };
    }

    case "request_received": {
      const { html, text } = layout({
        preheader: "Ta demande est bien arrivée, elle attend d'être validée.",
        title: "Demande bien reçue",
        intro: [
          hello,
          `Ta demande pour le <strong>${esc(when)}</strong> est bien arrivée. ${BRAND} va la valider : tu recevras un e-mail dès qu'elle sera acceptée.`,
          "Ce n'est pas encore une confirmation définitive.",
        ],
        rows: recap(ctx, false),
        button: { label: "Suivre ma demande", href: ctx.links.tracking },
        logoUrl,
      });
      return { subject: `Demande reçue — ${BRAND}`, html, text, attachIcs: false };
    }

    case "accepted": {
      const deadline = b.expires_at ? dateTimeLong(b.expires_at).toLowerCase() : null;
      const { html, text } = layout({
        preheader: "Il te reste à confirmer ton rendez-vous.",
        title: "Ta demande a été acceptée",
        intro: [
          hello,
          `Bonne nouvelle : ${BRAND} a accepté ta demande pour le <strong>${esc(when)}</strong>.`,
          `Dernière étape : confirme ton rendez-vous${deadline ? ` avant le <strong>${esc(deadline)}</strong>` : ""}. Sans confirmation, le créneau sera libéré.`,
        ],
        rows: recap(ctx, false),
        button: ctx.links.confirm ? { label: "Confirmer mon rendez-vous", href: ctx.links.confirm } : undefined,
        after: ["Ce lien est personnel : ne le transfère pas."],
        logoUrl,
      });
      return { subject: `Ta demande a été acceptée — ${BRAND}`, html, text, attachIcs: false };
    }

    case "confirmed": {
      const { html, text } = layout({
        preheader: `Rendez-vous confirmé : ${when}.`,
        title: "Rendez-vous confirmé",
        intro: [hello, `Ton rendez-vous du <strong>${esc(when)}</strong> est confirmé. À bientôt !`],
        rows: recap(ctx, true),
        button: { label: "Voir mon rendez-vous", href: ctx.links.tracking },
        after: [
          `Un empêchement ? Annule depuis ce lien jusqu'à ${ctx.settings.client_cancel_cutoff_hours} h avant le rendez-vous, pour libérer le créneau.`,
          "Le fichier joint permet d'ajouter le rendez-vous à ton calendrier.",
        ],
        logoUrl,
      });
      return { subject: `Rendez-vous confirmé — ${BRAND}`, html, text, attachIcs: true };
    }

    case "refused": {
      const reason = typeof ctx.payload.reason === "string" && ctx.payload.reason ? ctx.payload.reason : null;
      const { html, text } = layout({
        preheader: "Ta demande n'a pas pu être acceptée.",
        title: "Mise à jour de ta demande",
        intro: [
          hello,
          `${BRAND} ne peut malheureusement pas te recevoir le <strong>${esc(when)}</strong>.`,
          ...(reason ? [`Message : « ${esc(reason)} »`] : []),
          "Tu peux choisir un autre créneau quand tu veux.",
        ],
        button: { label: "Choisir un autre créneau", href: ctx.links.book },
        logoUrl,
      });
      return { subject: `Mise à jour de ta demande — ${BRAND}`, html, text, attachIcs: false };
    }

    case "cancelled": {
      const byClient = ctx.payload.by === "client";
      const reason = typeof ctx.payload.reason === "string" && ctx.payload.reason ? ctx.payload.reason : null;
      const { html, text } = layout({
        preheader: byClient ? "Ton annulation est prise en compte." : "Ton rendez-vous a été annulé.",
        title: byClient ? "Annulation prise en compte" : "Rendez-vous annulé",
        intro: [
          hello,
          byClient
            ? `Ton rendez-vous du <strong>${esc(when)}</strong> est bien annulé.`
            : `Ton rendez-vous du <strong>${esc(when)}</strong> a été annulé par ${BRAND}.`,
          ...(reason ? [`Message : « ${esc(reason)} »`] : []),
        ],
        button: { label: "Réserver un autre créneau", href: ctx.links.book },
        logoUrl,
      });
      return { subject: `Rendez-vous annulé — ${BRAND}`, html, text, attachIcs: false };
    }

    case "modified": {
      const changes = (Array.isArray(ctx.payload.changes) ? ctx.payload.changes : []) as { field: string; before?: unknown; after?: unknown }[];
      const lines = changes.map(describeChange).filter((x): x is string => Boolean(x));
      const { html, text } = layout({
        preheader: "Les informations de ton rendez-vous ont changé.",
        title: "Ton rendez-vous a été modifié",
        intro: [hello, `${BRAND} a modifié ton rendez-vous :`, ...lines.map((l) => `• ${esc(l)}`)],
        rows: recap(ctx, b.status === "confirmed"),
        button: { label: "Voir mon rendez-vous", href: ctx.links.tracking },
        after: b.status === "accepted" ? ["Pense à confirmer ton rendez-vous avec le lien reçu dans l'e-mail d'acceptation."] : [],
        logoUrl,
      });
      return { subject: `Ton rendez-vous a été modifié — ${BRAND}`, html, text, attachIcs: b.status === "confirmed" };
    }

    case "expired": {
      const wasAccepted = ctx.payload.previous_status === "accepted";
      const { html, text } = layout({
        preheader: "Le créneau a été libéré.",
        title: wasAccepted ? "Délai de confirmation dépassé" : "Ta demande a expiré",
        intro: [
          hello,
          wasAccepted
            ? `Ton rendez-vous du <strong>${esc(when)}</strong> n'a pas été confirmé à temps : le créneau a été libéré.`
            : `Ta demande pour le <strong>${esc(when)}</strong> n'a pas pu être traitée à temps : le créneau a été libéré.`,
          "Tu peux faire une nouvelle demande quand tu veux.",
        ],
        button: { label: "Choisir un créneau", href: ctx.links.book },
        logoUrl,
      });
      return { subject: `${wasAccepted ? "Rendez-vous non confirmé" : "Demande expirée"} — ${BRAND}`, html, text, attachIcs: false };
    }

    case "reminder": {
      const { html, text } = layout({
        preheader: `Rappel : ${when}.`,
        title: "Rappel de ton rendez-vous",
        intro: [hello, `Petit rappel : ton rendez-vous est prévu le <strong>${esc(when)}</strong>.`],
        rows: recap(ctx, true),
        button: { label: "Voir mon rendez-vous", href: ctx.links.tracking },
        logoUrl,
      });
      return { subject: `Rappel : ton rendez-vous — ${BRAND}`, html, text, attachIcs: false };
    }
  }
}

/** Un e-mail en file est-il toujours d'actualité ? Sinon il est ignoré (« skipped ») au lieu d'induire en erreur. */
export function stillRelevant(template: EmailTemplate, b: Booking, now = new Date()): boolean {
  switch (template) {
    case "admin_new_request":
    case "request_received":
      return b.status === "pending";
    case "accepted":
      return b.status === "accepted";
    case "confirmed":
      return b.status === "confirmed" || b.status === "completed";
    case "refused":
      return b.status === "refused";
    case "cancelled":
    case "admin_client_cancelled":
      return b.status === "cancelled";
    case "modified":
      return b.status === "pending" || b.status === "accepted" || b.status === "confirmed";
    case "expired":
      return b.status === "expired";
    case "reminder":
      return b.status === "confirmed" && new Date(b.starts_at) > now;
  }
}
