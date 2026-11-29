import clsx from "clsx";
import Link from "next/link";
import { forwardRef } from "react";
import { STATUS_TONE, type Tone } from "@/lib/format";

/* ------------------------------------------------------------------ Boutons */

type Variant = "primary" | "secondary" | "ghost" | "danger" | "sun";

const variants: Record<Variant, string> = {
  primary: "bg-brand-700 text-white hover:bg-brand-800",
  secondary: "bg-white text-ink ring-1 ring-black/10 hover:bg-black/[0.03]",
  ghost: "text-ink/70 hover:text-ink hover:bg-black/[0.04]",
  danger: "bg-clay-600 text-white hover:bg-clay-500",
  sun: "bg-sun-500 text-ink hover:bg-sun-400",
};

const sizes = {
  sm: "h-8 px-3 text-sm gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-base gap-2",
};

type BtnProps = {
  variant?: Variant;
  size?: keyof typeof sizes;
  loading?: boolean;
};

export function buttonClass({ variant = "primary", size = "md" }: BtnProps = {}) {
  return clsx(
    "inline-flex items-center justify-center rounded-xl font-semibold transition-colors",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
    "disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
    variants[variant],
    sizes[size],
  );
}

export const Button = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & BtnProps>(
  function Button({ variant, size, loading, className, children, disabled, ...props }, ref) {
    return (
      <button ref={ref} className={clsx(buttonClass({ variant, size }), className)} disabled={disabled || loading} {...props}>
        {loading && <Spinner className="size-4" />}
        {children}
      </button>
    );
  },
);

export function ButtonLink({
  href,
  variant,
  size,
  className,
  children,
}: BtnProps & { href: string; className?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={clsx(buttonClass({ variant, size }), className)}>
      {children}
    </Link>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={clsx("animate-spin", className)} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ Formulaires */

const fieldBase =
  "w-full rounded-xl border-0 bg-white px-3.5 text-sm text-ink ring-1 ring-black/10 placeholder:text-ink/40 " +
  "focus:ring-2 focus:ring-brand-600 focus:outline-none transition-shadow disabled:bg-black/[0.03]";

export function Field({
  label,
  error,
  hint,
  children,
  className,
}: {
  label?: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={clsx("block", className)}>
      {label && <span className="mb-1.5 block text-sm font-medium text-ink/80">{label}</span>}
      {children}
      {error ? (
        <span className="mt-1.5 block text-xs font-medium text-clay-600">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-xs text-ink/50">{hint}</span>
      ) : null}
    </label>
  );
}

/** Hauteur par défaut, sauf si une hauteur (h-…) est fournie explicitement. */
const height = (className: string | undefined, fallback: string) => (className && /(^|\s)h-/.test(className) ? undefined : fallback);

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={clsx(fieldBase, height(className, "h-11"), className)} {...props} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={clsx(fieldBase, "py-2.5 min-h-28", className)} {...props} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...props },
  ref,
) {
  return (
    <select ref={ref} className={clsx(fieldBase, "select-field", height(className, "h-11"), className)} {...props}>
      {children}
    </select>
  );
});

/* ------------------------------------------------------------------ Affichage */

const tones: Record<Tone, string> = {
  neutral: "bg-black/[0.05] text-ink/70",
  green: "bg-brand-50 text-brand-800 ring-1 ring-brand-200",
  amber: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
  red: "bg-red-50 text-red-700 ring-1 ring-red-200",
  blue: "bg-sky-50 text-sky-800 ring-1 ring-sky-200",
  violet: "bg-violet-50 text-violet-800 ring-1 ring-violet-200",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status, label }: { status?: string; label?: string }) {
  if (!status) return null;
  return (
    <Badge tone={STATUS_TONE[status] ?? "neutral"}>
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {label ?? status}
    </Badge>
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={clsx("rounded-2xl bg-white ring-1 ring-black/[0.06] shadow-sm", className)}>{children}</div>;
}

export function Alert({ tone = "red", children }: { tone?: "red" | "green" | "amber"; children: React.ReactNode }) {
  const t = {
    red: "bg-red-50 text-red-800 ring-red-200",
    green: "bg-brand-50 text-brand-900 ring-brand-200",
    amber: "bg-amber-50 text-amber-900 ring-amber-200",
  }[tone];
  return <div className={clsx("rounded-xl px-4 py-3 text-sm ring-1", t)}>{children}</div>;
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-black/10 bg-white/60 px-6 py-14 text-center">
      {icon && <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">{icon}</div>}
      <h3 className="font-semibold text-ink">{title}</h3>
      {children && <p className="mt-1 max-w-sm text-sm text-ink/60">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  // Couleur stable dérivée du nom
  const palette = ["bg-brand-700", "bg-sun-500 text-ink", "bg-clay-600", "bg-sky-700", "bg-violet-700", "bg-brand-900"];
  const idx = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length;
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <div
      className={clsx(
        "grid shrink-0 place-items-center rounded-xl font-bold text-white",
        palette[idx],
        className ?? "size-12 text-base",
      )}
      aria-hidden
    >
      {letters || "?"}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-1.5 text-ink/60">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("animate-pulse rounded-xl bg-black/[0.06]", className)} />;
}

/* ------------------------------------------------------------------ Navigation locale */

/** Pagination à boutons pour les pages client (état local). */
export function Pager({ page, lastPage, onPage }: { page: number; lastPage: number; onPage: (p: number) => void }) {
  if (lastPage <= 1) return null;
  return (
    <div className="mt-6 flex items-center justify-center gap-3 text-sm">
      <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>Précédent</Button>
      <span className="tabular-nums text-ink/60">Page {page} / {lastPage}</span>
      <Button size="sm" variant="secondary" disabled={page >= lastPage} onClick={() => onPage(page + 1)}>Suivant</Button>
    </div>
  );
}

/** Barre d'onglets / filtres segmentés. */
export function Tabs<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-xl bg-black/[0.04] p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={clsx(
            "shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition",
            value === o.value ? "bg-white shadow-sm" : "text-ink/55 hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
