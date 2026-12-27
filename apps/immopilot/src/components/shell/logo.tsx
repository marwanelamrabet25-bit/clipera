import { cn } from "@/lib/utils";
/** Le repère : un toit qui est aussi une aiguille de cap. */
export const Mark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden><rect width="32" height="32" rx="8" fill="#101828" /><path d="M16 6.5 25 24.2c.4.8-.4 1.6-1.2 1.2L16 21.6V6.5Z" fill="#3478F6" /><path d="M16 6.5 7 24.2c-.4.8.4 1.6 1.2 1.2l7.8-3.8V6.5Z" fill="#fff" /></svg>
);
export const Logo = ({ className }: { className?: string }) => <span className={cn("flex items-center gap-2.5", className)}><Mark /><span className="text-[0.95rem] font-semibold tracking-[0.02em] text-navy">PILOT IMMO</span></span>;
