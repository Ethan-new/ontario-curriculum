import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { SearchButton, SearchDialog } from "@/components/search-dialog";
import { SelectionTray } from "@/components/selection-tray";
import { index } from "@/lib/curriculum";
import { gradesOf } from "@/lib/search";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Curriculum Explorer — Ontario expectations, instantly", template: "%s · Curriculum Explorer" },
  description:
    "Search every Ontario curriculum expectation in milliseconds, pick the ones you need, and paste them into your lesson plan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur print:hidden">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
            <Link href="/" className="flex items-baseline gap-2 font-semibold tracking-tight">
              Curriculum Explorer
              <span className="hidden text-xs font-normal text-muted-foreground sm:inline">Ontario K–12 · unofficial</span>
            </Link>
            <div className="ml-auto w-full max-w-xs">
              <SearchButton compact />
            </div>
          </div>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="mt-16 border-t py-8 text-sm text-muted-foreground print:hidden">
          <div className="mx-auto max-w-6xl space-y-1 px-4">
            <p>
              Unofficial tool, not affiliated with the Government of Ontario. Curriculum content © King&apos;s Printer for
              Ontario, from{" "}
              <a className="underline" href="https://www.dcp.edu.gov.on.ca/en/curriculum">
                dcp.edu.gov.on.ca
              </a>
              . Always confirm against the official curriculum.
            </p>
            <p>Snapshot taken {index.generatedAt}.</p>
          </div>
        </footer>
        <SearchDialog
          subjectOptions={index.subjects.flatMap(({ slug, title, level, courses }) => {
            const searchable = courses.filter((c) => c.count);
            return searchable.length ? [{ slug, title, level, grades: [...new Set(searchable.flatMap((c) => gradesOf(c.grade)))] }] : [];
          })}
        />
        <SelectionTray />
      </body>
    </html>
  );
}
