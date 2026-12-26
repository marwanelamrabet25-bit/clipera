export type Card = { t: "client" | "bien" | "dossier" | "alerte" | string; href: string; title: string; sub?: string | null; tel?: string };
export type Line = { label: string; value: string; before?: string };
export type EditField = { key: string; label: string; type: "text" | "textarea" | "money" | "select"; options?: { value: string; label: string }[] };
export type ProposalPayload = { input: Record<string, unknown>; lines: Line[]; warnings: string[]; form?: "contact" | "task" | "appointment"; edit?: EditField[] };
export type Proposal = { id: string; action: string; summary: string; status: string; payload: ProposalPayload; result: { link?: string; text?: string } | null; error: string | null };
export type Msg = { id: string; role: "user" | "assistant"; content: string; input_mode: string; cards: Card[]; proposals: Proposal[]; created_at: string };
export type Ev = { e: "conv"; id: string; title: string } | { e: "step"; label: string } | { e: "text"; d: string } | { e: "card"; card: Card } | { e: "proposal"; p: Proposal } | { e: "done"; id: string } | { e: "error"; message: string };
