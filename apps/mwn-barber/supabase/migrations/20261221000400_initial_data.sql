-- ════════════════════════════════════════════════════════════════════════
-- MWN BARBER — Configuration initiale (données réelles, pas de données de test)
-- • Prestation unique : Coupe homme, tarif normal 10 €.
-- • Offre de lancement Noël / Nouvel An : 5 €, jusqu'au 4 janvier 2027 inclus
--   (date modifiable dans Prestations ; le tarif repasse à 10 € automatiquement).
-- • Aucun horaire d'ouverture n'est inventé : à renseigner dans « Disponibilités ».
-- ════════════════════════════════════════════════════════════════════════

insert into public.settings (id) values (1) on conflict (id) do nothing;

with svc as (
  insert into public.services (name, duration_minutes, price_cents, sort_order)
  values ('Coupe homme', 30, 1000, 0)
  returning id
)
insert into public.promotions (service_id, label, price_cents, starts_at, ends_at, applies_on)
select id, 'Offre de lancement', 500, null, '2027-01-05 00:00:00 Europe/Paris'::timestamptz, 'appointment'
from svc;
