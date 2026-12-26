// Fragments de sélection réutilisés par les fiches.
const PROP = "properties(id, title, type, city)", CONT = "contacts(id, display_name)";
export const TASK_SEL = `id, title, description, kind, priority, status, due_date, due_time, assigned_to, contact_id, property_id, transaction_id, mandate_id, completed_at, ${CONT}, ${PROP}, transactions(id, title)` as const;
export const APPT_SEL = `id, type, title, starts_at, ends_at, status, location, notes, assigned_to, ${CONT}, ${PROP}, visits(id, status)` as const;
export const VISIT_SEL = "id, status, scheduled_at, assigned_to, contacts(id, display_name), properties(id, title, type, city, address), visit_reports(interest, next_action, comments)" as const;
export const DOC_SEL = `id, name, category, mime_type, size_bytes, visibility, created_at, uploaded_by, contact_id, property_id, mandate_id, transaction_id, ${CONT}, ${PROP}, mandates(id, number), transactions(id, title)` as const;
export const LOG_SEL = `id, kind, summary, details, occurred_at, actor_id, ${CONT}, ${PROP}` as const;
