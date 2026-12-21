"use client";
import { useTransition } from "react";
import { CheckCheck } from "lucide-react";
import { markAllRead } from "@/app/admin/actions/notifications";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function MarkAllReadButton() {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <Button
      loading={pending}
      icon={<CheckCheck className="size-4" />}
      onClick={() => start(async () => {
        const r = await markAllRead();
        if (!r.ok) toast.error(r.error);
      })}
    >
      Tout marquer comme lu
    </Button>
  );
}
