import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("mx-auto w-full max-w-6xl px-5 sm:px-8", className)}>{children}</div>;
}

export function Section({
  children,
  className,
  tone = "white",
  id,
  labelledBy,
}: {
  children: ReactNode;
  className?: string;
  tone?: "white" | "ivory" | "navy";
  id?: string;
  labelledBy?: string;
}) {
  const tones = {
    white: "bg-white text-ink",
    ivory: "bg-ivory text-ink",
    navy: "bg-navy text-white",
  };
  return (
    <section id={id} aria-labelledby={labelledBy} className={cx("py-16 sm:py-24", tones[tone], className)}>
      <Container>{children}</Container>
    </section>
  );
}

export function Eyebrow({ children, light }: { children: ReactNode; light?: boolean }) {
  return (
    <p className={cx("mb-3 text-sm font-semibold tracking-wide uppercase", light ? "text-gold" : "text-gold-700")}>
      {children}
    </p>
  );
}

export function H2({ children, id, light }: { children: ReactNode; id?: string; light?: boolean }) {
  return (
    <h2
      id={id}
      className={cx(
        "max-w-3xl text-2xl leading-snug font-bold text-balance sm:text-3xl lg:text-4xl",
        light ? "text-white" : "text-navy",
      )}
    >
      {children}
    </h2>
  );
}

export function Lead({ children, light, className }: { children: ReactNode; light?: boolean; className?: string }) {
  return (
    <p className={cx("mt-4 max-w-2xl text-base sm:text-lg", light ? "text-white/80" : "text-muted", className)}>
      {children}
    </p>
  );
}

const btnBase =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-6 py-3 text-base font-semibold transition-colors focus-visible:outline-2";
export const btn = {
  primary: cx(btnBase, "bg-navy text-white hover:bg-navy-700"),
  gold: cx(btnBase, "bg-gold text-navy hover:bg-[#c9ad79]"),
  outline: cx(btnBase, "border border-navy/20 bg-white text-navy hover:border-navy"),
  outlineLight: cx(btnBase, "border border-white/30 text-white hover:border-white"),
};

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: keyof typeof btn }) {
  return <Link {...props} className={cx(btn[variant], className)} />;
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("rounded-xl border border-line bg-white p-6", className)}>{children}</div>;
}

export function BulletList({ items, light }: { items: string[]; light?: boolean }) {
  return (
    <ul className="mt-6 grid gap-3 sm:grid-cols-2">
      {items.map((it) => (
        <li key={it} className="flex items-start gap-3">
          <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-gold" />
          <span className={light ? "text-white/90" : "text-ink"}>{it}</span>
        </li>
      ))}
    </ul>
  );
}
