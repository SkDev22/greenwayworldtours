/**
 * Material Symbols Rounded icon (self-hosted subset font).
 * Decorative by default — pass `label` to expose it to screen readers.
 * Only icons included in src/fonts/material-symbols-rounded.woff2 render;
 * see docs/DESIGN-SYSTEM.md to add more.
 */
export function Icon({
  name,
  className = "",
  fill = false,
  label,
}: {
  name: string;
  className?: string;
  fill?: boolean;
  label?: string;
}) {
  return (
    <span
      className={`icon ${fill ? "icon-fill" : ""} ${className}`}
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      aria-label={label}
    >
      {name}
    </span>
  );
}
