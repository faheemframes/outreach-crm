import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { getAiConfigStatus } from "@/lib/ai";

export const metadata: Metadata = {
  title: "Outreach CRM — AI B2B Prospecting",
  description:
    "Human-in-the-loop AI-powered B2B prospecting and LinkedIn outreach CRM.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const aiStatus = getAiConfigStatus();

  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 font-sans text-slate-900">
        <AppShell aiMode={aiStatus.mode} aiModel={aiStatus.model}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
