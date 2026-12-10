import Link from "next/link";
import { DevLoginButton } from "@/components/auth/dev-login-button";
import { LoginForm } from "@/components/auth/login-form";
import { Logo } from "@/components/brand/logo";
import { LoginShowcase } from "@/components/brand/login-showcase";
import { FormAlert } from "@/components/common/form-alert";
import { stagger } from "@/components/common/motion";
import type { DevLoginState, LoginState } from "@/lib/auth/action-state";
import type { FormStateAction } from "@/lib/forms";
import { routes } from "@/lib/routes";

export type LoginScreenProps = {
  /** Safe same-origin path to continue to after sign-in. */
  next: string;
  /** The magic link in the URL was invalid or expired. */
  linkError: boolean;
  /** Omit to hide that sign-in method. */
  magicLinkAction?: FormStateAction<LoginState>;
  devLoginAction?: FormStateAction<DevLoginState>;
};

export function LoginScreen({ next, linkError, magicLinkAction, devLoginAction }: LoginScreenProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.25fr_1fr]">
      <LoginShowcase />

      <main className="flex flex-col justify-center px-6 py-12">
        <div className="mx-auto w-full max-w-sm space-y-8">
          <Link href={routes.home} className="rise w-fit lg:hidden">
            <Logo />
          </Link>
          <div className="rise space-y-2" style={stagger(1)}>
            <h1 className="text-4xl">
              Welcome <span className="text-iris">back</span>
            </h1>
            <p className="text-sm text-muted-foreground">Pick up where your contracts left off.</p>
          </div>
          {linkError ? <FormAlert>Sign-in link was invalid or expired.</FormAlert> : null}
          <div className="rise space-y-6" style={stagger(2)}>
            {magicLinkAction ? <LoginForm next={next} action={magicLinkAction} /> : null}
            {devLoginAction ? <DevLoginButton next={next} action={devLoginAction} /> : null}
            {!magicLinkAction && !devLoginAction ? (
              <p className="rounded-md border border-dashed border-sand bg-card px-4 py-3 text-sm text-muted-foreground">
                Sign-in is temporarily disabled.
              </p>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
