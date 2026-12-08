/** Section label: "01 —— Our philosophy". */
export function Eyebrow({
  no,
  children,
  tone = "dark",
  reveal = true,
  className = "",
}: {
  no?: string;
  children: React.ReactNode;
  tone?: "dark" | "light";
  reveal?: boolean;
  className?: string;
}) {
  return (
    <div
      data-reveal={reveal ? "" : undefined}
      className={`flex items-center gap-3.5 font-mono text-xs font-medium uppercase leading-none tracking-[.22em] ${
        tone === "light" ? "text-ivory/75" : "text-muted"
      } ${className}`}
    >
      {no && <span className={tone === "light" ? "text-lime" : "text-teal"}>{no}</span>}
      {no && <span className="h-px w-10 bg-current opacity-50" aria-hidden="true" />}
      {children}
    </div>
  );
}

/** Small monospace label used across boarding passes and forms. */
export function MonoLabel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <span className={`font-mono text-[10px] font-medium uppercase leading-none tracking-[.2em] ${className}`}>{children}</span>;
}
