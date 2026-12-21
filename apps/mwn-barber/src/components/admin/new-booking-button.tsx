"use client";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNewBooking, type NewBookingPrefill } from "./new-booking";

export function NewBookingButton({ prefill, className, label = "Ajouter un rendez-vous", variant = "primary", size = "md" }: {
  prefill?: NewBookingPrefill; className?: string; label?: string; variant?: "primary" | "secondary"; size?: "sm" | "md";
}) {
  const { open } = useNewBooking();
  return (
    <Button variant={variant} size={size} icon={<Plus className="size-4" />} onClick={() => open(prefill)} className={className}>
      {label}
    </Button>
  );
}
