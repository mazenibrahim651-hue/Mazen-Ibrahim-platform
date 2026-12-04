import Link from "next/link";
import { requireOwner } from "@/lib/admin/auth";
import { WebinarForm } from "@/components/admin/webinar-form";

export const metadata = { title: "New webinar" };

export default async function NewWebinarPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  await requireOwner();
  const sp = await searchParams;
  return (
    <div>
      <Link href="/admin/webinars" className="text-sm text-navy underline">← All webinars</Link>
      <h1 className="mt-3 text-2xl font-bold text-navy">New webinar</h1>
      <p className="text-sm text-muted">Starts as a draft unless you choose Open. The public page at /webinar always shows the next open webinar.</p>
      {sp.e && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{sp.e}</p>}
      <div className="mt-6 rounded-xl border border-line bg-white p-5">
        <WebinarForm />
      </div>
    </div>
  );
}
