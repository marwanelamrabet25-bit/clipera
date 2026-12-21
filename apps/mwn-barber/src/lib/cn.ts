import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** Fusion de classes : en cas de conflit (ex. « hidden » et « inline-flex »), la dernière l'emporte. */
const merge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["2xs"],
      color: [
        "canvas", "surface", "raised", "overlay", "fg", "fg-2", "fg-3", "on-light", "line", "line-strong", "metal",
        "red", "red-strong", "red-wash", "red-line", "blue", "blue-strong", "blue-wash", "blue-line",
      ],
      shadow: ["pop"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return merge(clsx(inputs));
}
