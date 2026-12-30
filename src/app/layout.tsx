import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "CloudWise — Service-Model & Cloud Cost Advisor",
  description:
    "Recommend IaaS/PaaS/SaaS and deployment models, compare monthly ABES Cloud costs, simulate 24-hour elasticity, and analyze on-premise break-even.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <Navbar />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
            <p>
              CloudWise · Problem 2 · Fundamental Cloud Computing (25VA302) · All prices are simulated (ABES Cloud rate card).
            </p>
            <div className="flex items-center gap-4">
              <Link href="/how-we-decide" className="hover:text-indigo-600">
                How we decide
              </Link>
              <Link href="/health" className="hover:text-indigo-600">
                /health
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
