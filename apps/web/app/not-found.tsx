import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { NotFoundBody } from "@/components/brand/not-found-body";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto w-full max-w-6xl px-6 py-6">
        <Link href="/" aria-label="Hourglass home" className="w-fit">
          <Logo />
        </Link>
      </header>
      <main className="flex flex-1 flex-col">
        <NotFoundBody />
      </main>
    </div>
  );
}
