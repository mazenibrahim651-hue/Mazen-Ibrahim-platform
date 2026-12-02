import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-ivory p-6 text-center">
      <h1 className="text-2xl font-bold text-navy">الصفحة غير موجودة · Page not found</h1>
      <Link href="/" className="text-navy underline">الرئيسية · Home</Link>
    </main>
  );
}
