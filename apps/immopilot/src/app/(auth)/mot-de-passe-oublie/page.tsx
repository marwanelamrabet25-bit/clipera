import type { Metadata } from "next";
import { Forgot } from "@/components/auth/forms";
export const metadata: Metadata = { title: "Mot de passe oublié" };
export default function Page() { return <Forgot />; }
