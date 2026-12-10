import { LoginScreen } from "@/components/screens/login-screen";
import { FEATURES, isDevAuthEnabled } from "@/lib/auth/dev-mode";
import { safeNextPath } from "@/lib/auth/safe-next-path";
import { DEFAULT_SIGNED_IN_ROUTE } from "@/lib/routes";
import { login } from "./actions";
import { devLogin } from "./dev-actions";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <LoginScreen
      next={safeNextPath(next) ?? DEFAULT_SIGNED_IN_ROUTE}
      linkError={Boolean(error)}
      magicLinkAction={FEATURES.magicLink ? login : undefined}
      devLoginAction={isDevAuthEnabled() ? devLogin : undefined}
    />
  );
}
