import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TrueCost — Study Abroad Co-Pilot",
  description:
    "Calculate real year-by-year study-abroad costs, discover scholarships, compare commission-free education loans, and stress-test repayment risk.",
  icons: {
    icon: "/truecost-mark.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-[#F7F2E8] text-[#231811] selection:bg-[#1E4D3B]/20 selection:text-[#1E4D3B] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
