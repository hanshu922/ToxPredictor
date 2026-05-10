import type { ReactNode } from "react";

type Props = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
};

export function ChartShell({ title, subtitle, children, className = "" }: Props) {
  return (
    <div
      className={`min-w-0 rounded-2xl border border-white/[0.08] bg-[#0c0e14]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] backdrop-blur-md transition-shadow duration-300 hover:border-white/[0.12] hover:shadow-[0_0_0_1px_rgba(139,92,246,0.12),0_20px_50px_-24px_rgba(0,0,0,0.5)] md:p-5 ${className}`}
    >
      <div className="mb-3 flex items-start justify-between gap-2 border-b border-white/[0.06] pb-2.5">
        <div className="min-w-0 pr-1">
          <h4 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            {title}
          </h4>
          {subtitle ? <p className="mt-0.5 text-xs text-zinc-600">{subtitle}</p> : null}
        </div>
      </div>
      <div className="min-w-0 pt-0.5">{children}</div>
    </div>
  );
}
