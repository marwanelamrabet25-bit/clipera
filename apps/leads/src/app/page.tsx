import { redirect } from "next/navigation";

/** Racine : jamais de page vitrine. Le proxy redirige déjà ; ce rendu n'est qu'une sécurité. */
export default function Root() {
  redirect("/dashboard");
}
