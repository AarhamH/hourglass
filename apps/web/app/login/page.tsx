import Link from "next/link";
import { safeNextPath } from "@/lib/auth/safe-next-path";
import { MAGIC_LINK_ENABLED, isDevAuthEnabled } from "@/lib/auth/dev-mode";
import { Logo } from "@/components/brand/logo";
import { LoginShowcase } from "@/components/brand/login-showcase";
import { DevLoginButton } from "./dev-login-button";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const safeNext = safeNextPath(next) ?? "/dashboard";
  const devAuth = isDevAuthEnabled();
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.25fr_1fr]">
      <LoginShowcase />

      <main className="flex flex-col justify-center px-6 py-12">
        <div className="mx-auto w-full max-w-sm space-y-8">
          <Link href="/" className="rise w-fit lg:hidden">
            <Logo />
          </Link>
          <div className="rise space-y-2" style={{ "--i": 1 } as React.CSSProperties}>
            <h1 className="text-4xl">
              Welcome <span className="text-iris">back</span>
            </h1>
            <p className="text-sm text-muted-foreground">Pick up where your contracts left off.</p>
          </div>
          {error && (
            <p role="alert" className="rounded-md bg-stop-soft px-3 py-2 text-sm text-stop">
              Sign-in link was invalid or expired.
            </p>
          )}
          <div className="rise space-y-6" style={{ "--i": 2 } as React.CSSProperties}>
            {MAGIC_LINK_ENABLED && <LoginForm next={safeNext} />}
            {devAuth && <DevLoginButton next={safeNext} />}
            {!MAGIC_LINK_ENABLED && !devAuth && (
              <p className="rounded-md border border-dashed border-sand bg-card px-4 py-3 text-sm text-muted-foreground">
                Sign-in is temporarily disabled.
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
