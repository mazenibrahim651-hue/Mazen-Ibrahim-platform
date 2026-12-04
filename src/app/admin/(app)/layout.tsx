import Link from "next/link";
import { LayoutDashboard, LogOut, Radio, Settings, Users } from "lucide-react";
import { requireStaff } from "@/lib/admin/auth";
import { signOut } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function AdminAppLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-6">
            <Link href="/admin/dashboard" className="font-bold">Mazen Ibrahim · CRM</Link>
            <nav aria-label="Admin" className="flex items-center gap-1 text-sm">
              <Link href="/admin/dashboard" className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 hover:bg-white/10"><LayoutDashboard className="size-4" aria-hidden /> Dashboard</Link>
              <Link href="/admin/leads" className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 hover:bg-white/10"><Users className="size-4" aria-hidden /> Leads</Link>
              <Link href="/admin/webinars" className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 hover:bg-white/10"><Radio className="size-4" aria-hidden /> Webinars</Link>
              {staff.role === "owner" && (
                <Link href="/admin/settings" className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 hover:bg-white/10"><Settings className="size-4" aria-hidden /> Settings</Link>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-white/70">{staff.fullName || staff.email} · <span className="capitalize">{staff.role}</span></span>
            <form action={signOut}>
              <button className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-white/20 px-3 hover:bg-white/10"><LogOut className="size-4" aria-hidden /> Sign out</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8">{children}</main>
    </div>
  );
}
