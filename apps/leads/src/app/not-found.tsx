import Link from "next/link";

/** Adresse inconnue : page sobre, sans contenu public. */
export default function RootNotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas p-6 text-center">
      <p className="text-sm font-medium text-fg">Page introuvable</p>
      <Link href="/" className="text-[13px] text-primary-soft hover:underline">
        Retour à l&apos;application
      </Link>
    </main>
  );
}
