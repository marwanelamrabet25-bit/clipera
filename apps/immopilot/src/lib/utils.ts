import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({ extend: { classGroups: { shadow: [{ shadow: ["xs", "pop"] }] } } });
export const cn = (...i: ClassValue[]) => twMerge(clsx(i));
