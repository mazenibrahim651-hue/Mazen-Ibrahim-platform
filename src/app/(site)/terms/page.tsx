import { getLang } from "@/lib/lang-server";
import { pageMetadata } from "@/lib/seo";
import { getPublicSettings } from "@/lib/settings";
import { LegalPage } from "@/components/site/legal";

export async function generateMetadata() {
  const s = await getPublicSettings();
  return pageMetadata({
    path: "/terms",
    title: { ar: "الشروط والأحكام", en: "Terms" },
    description: { ar: "شروط استخدام الموقع والتقديم على الخدمات.", en: "Terms for using this site and applying for services." },
    noindex: !s.legalApproved,
  });
}

const AR = [
  { h: "طبيعة التقديم", p: ["تقديم طلب على الموقع مش تعاقد ومش التزام من أي طرف. الخدمات بتبدأ بعد اتفاق مكتوب يوضح النطاق والشروط."] },
  { h: "النتائج", p: ["مفيش ضمان لنتائج محددة. النتائج بتعتمد على عوامل كتير منها التزام البيزنس بالتنفيذ وظروف السوق.", "أي مؤشرات أداء مذكورة في الموقع أمثلة للقياس، مش وعود."] },
  { h: "المحتوى", p: ["محتوى الموقع للمعلومات العامة ومش استشارة مخصصة لحالتك. المنهجيات المعروفة المذكورة ملك أصحابها."] },
  { h: "الاستشارات العقارية", p: ["الاستشارات العقارية لا تضمن أي عائد استثماري، وقرار الشراء مسؤولية المشتري."] },
];
const EN = [
  { h: "Nature of applications", p: ["Submitting an application is not a contract or a commitment by either party. Services begin only after a written agreement defining scope and terms."] },
  { h: "Results", p: ["No specific results are guaranteed. Outcomes depend on many factors, including implementation by the business and market conditions.", "Any performance metrics mentioned on this site are examples of measurement, not promises."] },
  { h: "Content", p: ["Site content is general information, not advice tailored to your situation. Established methodologies mentioned belong to their respective authors."] },
  { h: "Real estate advisory", p: ["Real estate consultations do not guarantee any investment return; purchase decisions remain the buyer's responsibility."] },
];

export default async function TermsPage() {
  const [lang, s] = await Promise.all([getLang(), getPublicSettings()]);
  return <LegalPage lang={lang} approved={s.legalApproved} title={lang === "ar" ? "الشروط والأحكام" : "Terms"} sections={lang === "ar" ? AR : EN} />;
}
