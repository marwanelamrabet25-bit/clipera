import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({ extend: { theme: { text: ["corps", "chapo", "h1", "h2", "h3"] }, classGroups: { shadow: [{ shadow: ["xs", "pop"] }] } } });
export const cn = (...i: ClassValue[]) => twMerge(clsx(i));
