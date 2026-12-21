import { redirect } from "next/navigation";

// Pas de site vitrine : l'adresse principale mène directement à la réservation.
export default function Home() {
  redirect("/reserver");
}
