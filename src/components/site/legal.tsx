import type { Lang } from "@/lib/i18n";
import { Container } from "@/components/site/ui";

export function LegalPage({
  lang,
  title,
  approved,
  sections,
}: {
  lang: Lang;
  title: string;
  approved: boolean;
  sections: { h: string; p: string[] }[];
}) {
  return (
    <section className="bg-white">
      <Container className="max-w-3xl py-14 sm:py-20">
        {!approved && (
          <div role="note" className="mb-8 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            {lang === "ar"
              ? "مسودة: النص ده لسه تحت المراجعة القانونية وموافقة المالك قبل النشر النهائي."
              : "Draft: this text is pending legal review and owner approval before final publication."}
          </div>
        )}
        <h1 className="text-3xl font-bold text-navy">{title}</h1>
        {sections.map((s) => (
          <div key={s.h} className="mt-8">
            <h2 className="text-xl font-bold text-navy">{s.h}</h2>
            {s.p.map((p) => (
              <p key={p} className="mt-3 text-ink">{p}</p>
            ))}
          </div>
        ))}
      </Container>
    </section>
  );
}
