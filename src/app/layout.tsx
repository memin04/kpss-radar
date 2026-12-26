import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "kpss-radar — KPSS Kamu Personeli Alım Takip Platformu",
  description:
    "Ortaöğretim, Önlisans ve Lisans KPSS kamu personeli alım ilanlarını şehir, kurum ve uygunluk durumuna göre tek panelden takip edin.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${inter.variable} ${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F6F8FB] font-sans text-slate-900 selection:bg-blue-600/15 selection:text-blue-900">
        {children}
      </body>
    </html>
  );
}
