import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbJsonLd } from "@/lib/seo";

/** Fil d'Ariane visible + données structurées BreadcrumbList. */
export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  return (
    <>
      <nav aria-label="Fil d’Ariane" className="text-sm text-slate">
        <ol className="flex flex-wrap items-center gap-x-2">
          {/* La barre suit chaque niveau : si le fil passe à la ligne, elle reste en fin de ligne. */}
          <li className="flex items-center gap-2">
            <Link href="/" className="link-underline inline-block py-1.5 transition-colors hover:text-paper">
              Accueil
            </Link>
            <span aria-hidden>/</span>
          </li>
          {items.map((it, i) => (
            <li key={it.path} className="flex items-center gap-2">
              {i === items.length - 1 ? (
                <span aria-current="page" className="text-mist">
                  {it.name}
                </span>
              ) : (
                <>
                  <Link href={it.path} className="link-underline inline-block py-1.5 transition-colors hover:text-paper">
                    {it.name}
                  </Link>
                  <span aria-hidden>/</span>
                </>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={breadcrumbJsonLd(items)} />
    </>
  );
}
