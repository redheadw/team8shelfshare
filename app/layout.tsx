import type { Metadata } from "next";
import { Inter, Nunito } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Suspense } from "react";
import SessionHeader from "@/components/SessionHeader";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "ShelfShare",
    template: "%s | ShelfShare",
  },
  description:
    "Borrow what you need. Share what you have. A neighborhood lending library for Lake Valley.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${nunito.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Suspense fallback={<Header />}>
          <SessionHeader />
        </Suspense>
        {children}
        <Footer />
      </body>
    </html>
  );
}
