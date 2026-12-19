import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "FirstCut: shortlists you can defend",
  description:
    "FirstCut turns a pile of resumes into a shortlist a recruiter can trust, because every pick shows its proof.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex h-14 max-w-7xl items-center px-6">
            <Link href="/" className="text-base font-semibold tracking-tight text-ink">
              FirstCut
            </Link>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
