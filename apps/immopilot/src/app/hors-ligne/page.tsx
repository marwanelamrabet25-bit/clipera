import type { Metadata } from "next";
import { OfflinePage } from "@/components/shell/offline-page";
export const metadata: Metadata = { title: "Hors ligne" };
export default function Page() { return <OfflinePage />; }
