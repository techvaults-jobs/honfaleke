import { cn } from "@/lib/utils";
import { ApcMark } from "./apc-flag";

/** Campaign wordmark: FALEKE 2027 over ABIODUN JAMES, with the APC mark. */
export function Brand({ size = "md", sub, className, tone = "light" }: { size?: "md" | "lg"; sub?: string; className?: string; tone?: "light" | "dark" }) {
  const big = size === "lg";
  return (
    <div className={cn("flex items-center gap-3", tone === "light" ? "text-white" : "text-brand-900", className)}>
      <ApcMark size={big ? 52 : 38} />
      <div className="leading-none">
        <div className={cn("font-display font-black tracking-[0.04em] whitespace-nowrap", big ? "text-3xl" : "text-lg sm:text-xl")}>
          FALEKE <span className="text-gold-500">2027</span>
        </div>
        <div className={cn("mt-1 font-semibold tracking-[0.22em] uppercase opacity-80", big ? "text-xs" : "text-[10px]")}>{sub ?? "Abiodun James"}</div>
      </div>
    </div>
  );
}
