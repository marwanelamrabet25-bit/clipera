import type { Metadata } from "next";
import { PublicCard, PublicShell } from "@/components/public/public-shell";

export const metadata: Metadata = { title: "Données personnelles" };

export default function ConfidentialitePage() {
  return (
    <PublicShell>
      <PublicCard>
        <h1 className="display text-2xl text-fg">Données personnelles</h1>
        <div className="mt-5 space-y-4 text-sm leading-relaxed text-fg-2">
          <p><strong className="text-fg">Ce qui est collecté.</strong> Prénom, nom, e-mail, téléphone, date et heure souhaitées, et l&apos;adresse si le rendez-vous a lieu à domicile. Rien d&apos;autre.</p>
          <p><strong className="text-fg">Pourquoi.</strong> Uniquement pour gérer ta demande et ton rendez-vous (réponse, confirmation, éventuelle modification). Aucune donnée n&apos;est vendue ni utilisée pour de la publicité.</p>
          <p><strong className="text-fg">Qui y a accès.</strong> MWN BARBER uniquement. Ton adresse n&apos;est jamais affichée publiquement. Les données sont hébergées par Supabase (Union européenne) et les e-mails envoyés via Resend.</p>
          <p><strong className="text-fg">Combien de temps.</strong> Les coordonnées sont supprimées automatiquement après la durée de conservation fixée par MWN BARBER (3 ans par défaut après le dernier rendez-vous). Les rendez-vous anciens sont anonymisés.</p>
          <p><strong className="text-fg">Tes droits.</strong> Tu peux demander l&apos;accès, la rectification ou la suppression de tes données en répondant à l&apos;un des e-mails reçus. Tu peux aussi saisir la CNIL (cnil.fr).</p>
        </div>
      </PublicCard>
    </PublicShell>
  );
}
