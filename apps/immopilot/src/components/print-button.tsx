"use client";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "./ui/button";
export const PrintButton = ({ back }: { back: string }) => <div className="mb-8 flex items-center justify-between print:hidden"><Button variant="ghost" asChild><Link href={back}><ArrowLeft />Retour au bien</Link></Button><Button variant="primary" onClick={() => window.print()}><Printer />Imprimer ou enregistrer en PDF</Button></div>;
