import { getLang } from "@/lib/lang-server";
import { pageMetadata } from "@/lib/seo";
import { getPublicSettings } from "@/lib/settings";
import { LegalPage } from "@/components/site/legal";

export async function generateMetadata() {
  const s = await getPublicSettings();
  return pageMetadata({
    path: "/privacy",
    title: { ar: "سياسة الخصوصية", en: "Privacy policy" },
    description: { ar: "كيف نجمع بياناتك ونستخدمها ونحميها.", en: "How we collect, use and protect your data." },
    noindex: !s.legalApproved,
  });
}

const AR = [
  { h: "البيانات اللي بنجمعها", p: ["البيانات اللي بتكتبها في نماذج التقديم: الاسم، رقم الواتساب، البريد الإلكتروني، الدولة والمدينة، بيانات الشركة، دورك، والتحديات التجارية اللي بتشاركها.", "بيانات مصدر الزيارة (مثل الحملة أو المنصة اللي جيت منها) علشان نفهم أداء قنواتنا."] },
  { h: "إزاي بنستخدمها", p: ["لمراجعة طلبك، والتأكد من ملاءمة الخدمة، والتواصل معك بخصوص الطلب.", "مش بنبيع بياناتك، ومش بنرسل بياناتك الشخصية لأدوات التحليل أو الإعلانات."] },
  { h: "أدوات التحليل", p: ["أدوات التحليل (زي Google Analytics وMeta Pixel) مش بتشتغل غير بعد موافقتك، وبنرسل لها بيانات استخدام عامة بس من غير اسم أو رقم أو بريد."] },
  { h: "التخزين والحماية", p: ["البيانات بتتخزن في قاعدة بيانات محمية، والوصول ليها مقصور على فريق العمل المصرح له."] },
  { h: "حقوقك", p: ["تقدر تطلب نسخة من بياناتك أو حذفها في أي وقت عن طريق التواصل معنا من صفحة التواصل. بنتحقق من هويتك قبل التنفيذ."] },
  { h: "المدة", p: ["بنحتفظ بالبيانات طول ما هي لازمة لمتابعة الطلب أو العلاقة التجارية، أو حسب ما يتطلبه القانون."] },
];
const EN = [
  { h: "Data we collect", p: ["Details you enter in application forms: name, WhatsApp number, email, country and city, company details, your role, and the business challenges you share.", "Visit source information (such as the campaign or platform you came from) to understand channel performance."] },
  { h: "How we use it", p: ["To review your application, confirm service fit, and contact you about it.", "We do not sell your data, and we do not send your personal details to analytics or advertising tools."] },
  { h: "Analytics", p: ["Analytics tools (such as Google Analytics and Meta Pixel) only run after you consent, and receive general usage data only, never your name, number or email."] },
  { h: "Storage and security", p: ["Data is stored in a secured database, with access limited to authorised team members."] },
  { h: "Your rights", p: ["You can request a copy of your data or its deletion at any time via the contact page. We verify your identity before acting."] },
  { h: "Retention", p: ["We keep data for as long as needed to handle your application or business relationship, or as required by law."] },
];

export default async function PrivacyPage() {
  const [lang, s] = await Promise.all([getLang(), getPublicSettings()]);
  return <LegalPage lang={lang} approved={s.legalApproved} title={lang === "ar" ? "سياسة الخصوصية" : "Privacy policy"} sections={lang === "ar" ? AR : EN} />;
}
