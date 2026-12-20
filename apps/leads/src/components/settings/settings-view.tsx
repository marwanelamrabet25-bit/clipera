"use client";

import { Database, KanbanSquare, LogOut, PlugZap, ShieldCheck, UserRound } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/misc";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import type { IntegrationState } from "@/domain/integrations";
import { DataPanel, type AuditRow, type SuppressionRow } from "./data-panel";
import { IntegrationsPanel } from "./integrations-panel";
import { PasswordForm } from "./password-form";
import { ProfileForm, type SettingsRow } from "./profile-form";
import { StatusesEditor, type StatusRow } from "./statuses-editor";

const TABS = [
  { id: "profil", label: "Profil", icon: <UserRound /> },
  { id: "pipeline", label: "Pipeline", icon: <KanbanSquare /> },
  { id: "integrations", label: "Intégrations", icon: <PlugZap /> },
  { id: "donnees", label: "Données et RGPD", icon: <Database /> },
  { id: "securite", label: "Sécurité", icon: <ShieldCheck /> },
] as const;

export function SettingsView({
  tab,
  email,
  settings,
  statuses,
  integrations,
  suppression,
  audit,
}: {
  tab: string;
  email: string | null;
  settings: SettingsRow;
  statuses: StatusRow[];
  integrations: IntegrationState[];
  suppression: SuppressionRow[];
  audit: AuditRow[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const current = TABS.some((t) => t.id === tab) ? tab : "profil";

  return (
    <div className="mx-auto w-full max-w-[1100px] p-4 sm:p-6">
      <Tabs value={current} onValueChange={(v) => router.replace(v === "profil" ? pathname : `${pathname}?onglet=${v}`, { scroll: false })}>
        <TabsList>
          {TABS.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              {t.icon}
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="pt-4">
          <TabsContent value="profil">
            <ProfileForm settings={settings} />
          </TabsContent>
          <TabsContent value="pipeline">
            <StatusesEditor statuses={statuses} />
          </TabsContent>
          <TabsContent value="integrations">
            <IntegrationsPanel integrations={integrations} />
          </TabsContent>
          <TabsContent value="donnees">
            <DataPanel retentionMonths={settings.retention_months} suppression={suppression} audit={audit} />
          </TabsContent>
          <TabsContent value="securite">
            <div className="grid gap-4">
              <PasswordForm />
              <Card>
                <CardHeader title="Accès" />
                <div className="grid gap-3 p-4 text-[13px] text-muted">
                  <p>
                    Connecté en tant que <span className="font-medium text-fg">{email ?? "—"}</span>.
                  </p>
                  <ul className="list-disc space-y-1 pl-5">
                    <li>Application privée : aucune inscription publique. Seules les adresses présentes dans la liste d&apos;accès autorisée de la base peuvent se connecter.</li>
                    <li>Chaque page et chaque route d&apos;API vérifie la session et l&apos;appartenance côté serveur ; les données sont protégées par la sécurité au niveau des lignes (RLS) de Supabase.</li>
                    <li>Les clés d&apos;API (IA, etc.) restent côté serveur, dans les variables d&apos;environnement : elles ne sont jamais envoyées au navigateur ni écrites dans les journaux.</li>
                    <li>
                      Pour autoriser ou retirer une adresse : éditeur SQL Supabase,{" "}
                      <code className="rounded bg-overlay px-1 font-mono text-xs">insert into private.allowed_emails(email) values (&apos;…&apos;)</code> ou{" "}
                      <code className="rounded bg-overlay px-1 font-mono text-xs">delete from private.allowed_emails where email = &apos;…&apos;</code> (effet immédiat).
                    </li>
                  </ul>
                  <form action="/auth/signout" method="post">
                    <Button type="submit" variant="secondary">
                      <LogOut />
                      Se déconnecter
                    </Button>
                  </form>
                </div>
              </Card>
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
