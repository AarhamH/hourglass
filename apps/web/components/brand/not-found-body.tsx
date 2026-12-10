import Link from "next/link";
import { HourglassMark } from "@/components/brand/logo";

/** Body of the 404 page, shared by the public and in-app versions. */
export function NotFoundBody() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-start justify-center gap-5 px-6 pb-24">
        <HourglassMark className="size-10 text-muted-foreground" />
        <p className="font-mono text-sm text-muted-foreground">404</p>
        <h1 className="text-4xl">This page has run out.</h1>
        <p className="text-muted-foreground">
          The link may be old, or the contract may belong to another workspace.
        </p>
        <div className="flex items-center gap-5 pt-2">
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-[#454b93]"
          >
            Go to dashboard
          </Link>
          <Link href="/" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Home
          </Link>
        </div>
    </div>
  );
}
