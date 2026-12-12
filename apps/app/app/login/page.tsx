import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { SiteHeader } from "@/components/site-header";
import { currentLoginChallenge } from "@/lib/login-step";
import { getSession } from "@/lib/session";
import { safeNext } from "@/lib/time";

export const metadata = { title: "Login", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const session = await getSession();
  const { next } = await searchParams;
  const dest = safeNext(next);
  if (session) redirect(dest);
  const step = await currentLoginChallenge();
  return (
    <>
      <SiteHeader />
      <main id="content" className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-10">
        <img src="/brand/wordmark.webp" alt="NerdCard. Connect. Share. Network." width={1186} height={752} className="mb-6 w-full" />
        <div className="panel p-5">
          <h1 className="font-display mb-4 text-2xl font-semibold">{step ? "Check that it's you" : "Sign in"}</h1>
          <LoginForm next={dest} mode={step ?? "password"} />
        </div>
      </main>
    </>
  );
}
