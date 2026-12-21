import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TrueCost — Commission-Free Education Loan & Total Cost Co-Pilot",
  description:
    "Institutional, source-cited Total Cost, loan repayment ranking, ROI trajectory, and risk analysis for international STEM students.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-[#F6F7F5] text-[#111827] selection:bg-[#1B4332]/15 selection:text-[#1B4332]">
        {children}
      </body>
    </html>
  );
}
