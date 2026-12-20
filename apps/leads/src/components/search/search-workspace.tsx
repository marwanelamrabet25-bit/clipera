"use client";

import { ArrowLeft, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import type { SearchParams } from "@/domain/search/params";
import { JobPanel } from "./job-panel";
import { SearchForm } from "./search-form";

export function SearchWorkspace({ jobId, initial, aside }: { jobId: string | null; initial: SearchParams | null; aside?: React.ReactNode }) {
  const router = useRouter();
  if (jobId) {
    return (
      <div className="grid gap-4">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => router.push("/research-history")}>
            <ArrowLeft className="size-3.5" /> Historique
          </Button>
          <Button variant="secondary" size="sm" className="ml-auto" onClick={() => router.push("/search")}>
            <Plus className="size-3.5" /> Nouvelle recherche
          </Button>
        </div>
        <JobPanel key={jobId} jobId={jobId} />
      </div>
    );
  }
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <SearchForm initial={initial} onLaunched={(id) => router.push(`/search?job=${id}`)} />
      {aside}
    </div>
  );
}
