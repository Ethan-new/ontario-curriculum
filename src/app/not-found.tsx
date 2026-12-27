import type { Metadata } from "next";
import Link from "next/link";
import { SearchButton } from "@/components/search-dialog";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-2 mb-6 text-muted-foreground">
        Search for an expectation or course code, or{" "}
        <Link href="/" className="text-primary underline">
          browse every grade and course
        </Link>
        .
      </p>
      <SearchButton />
    </main>
  );
}
