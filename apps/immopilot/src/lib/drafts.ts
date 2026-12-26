"use client";
// Brouillons de compte rendu gardés sur l'appareil tant que le serveur n'a pas confirmé l'enregistrement.
export type VisitDraft = { visit_id: string; title: string; report: Record<string, unknown>; followUp: { title: string; due_date: string; contact_id: string | null; property_id: string | null } | null; ready: boolean; saved_at: string };
const K = "immopilot:comptes-rendus"; export const DRAFT_EVENT = "immopilot:brouillons";
export const readDrafts = (): Record<string, VisitDraft> => { try { return JSON.parse(localStorage.getItem(K) ?? "{}"); } catch { return {}; } };
const write = (d: Record<string, VisitDraft>) => { try { localStorage.setItem(K, JSON.stringify(d)); window.dispatchEvent(new Event(DRAFT_EVENT)); return true; } catch { return false; } };
export const putDraft = (d: VisitDraft) => write({ ...readDrafts(), [d.visit_id]: d });
export const dropDraft = (id: string) => { const d = readDrafts(); delete d[id]; write(d); };
export const clearDrafts = () => { try { localStorage.removeItem(K); } catch { /* stockage indisponible */ } };
