import Link from "next/link";
import { CORE_PLACEHOLDER } from "@hourglass/core";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4">
      <h1 className="text-4xl font-semibold">Hourglass</h1>
      <p className="text-muted-foreground">Know when creator ad rights run out.</p>
      <Link href="/login" className="underline">
        Log in
      </Link>
      <span className="sr-only">{CORE_PLACEHOLDER}</span>
    </main>
  );
}
