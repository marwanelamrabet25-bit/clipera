-- L'assistant n'existe plus dans le logiciel. Les échanges déjà enregistrés sont conservés tels quels,
-- mais l'application ne peut plus ni les lire ni en ajouter. Ils disparaissent avec l'espace ou le compte, comme avant.
revoke all on public.ai_conversations, public.ai_messages, public.ai_action_proposals from anon, authenticated;
