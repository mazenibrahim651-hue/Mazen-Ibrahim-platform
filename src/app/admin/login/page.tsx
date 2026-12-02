import { isSupabaseConfigured } from "@/lib/env";
import { LoginForm } from "./form";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return (
    <main className="flex min-h-dvh items-center justify-center p-5">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-8">
        <h1 className="text-xl font-bold text-navy">Admin sign in</h1>
        <p className="mt-1 mb-6 text-sm text-muted">Staff accounts only.</p>
        {isSupabaseConfigured ? (
          <LoginForm notice={e === "forbidden" ? "This account does not have admin access." : undefined} />
        ) : (
          <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
            Supabase is not configured. Set the environment variables described in DATABASE_SETUP.md.
          </p>
        )}
      </div>
    </main>
  );
}
