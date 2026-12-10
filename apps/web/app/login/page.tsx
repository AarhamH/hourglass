import { safeNextPath } from "@/lib/auth/safe-next-path";
import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          Sign-in link was invalid or expired.
        </p>
      )}
      <LoginForm next={safeNextPath(next) ?? "/dashboard"} />
    </main>
  );
}
