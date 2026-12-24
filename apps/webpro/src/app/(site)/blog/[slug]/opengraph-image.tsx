import { ogSheet, ogSize, ogContentType } from "@/lib/og";
import { articles, articleBySlug } from "@/content/articles";

export const alt = "Article de WEBPRO AGENCY";
export const size = ogSize;
export const contentType = ogContentType;

export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = articleBySlug(slug);
  return ogSheet({ title: a?.title ?? "Conseils", note: a ? `Conseils, ${a.readingMinutes} min de lecture` : undefined, tone: "paper" });
}
