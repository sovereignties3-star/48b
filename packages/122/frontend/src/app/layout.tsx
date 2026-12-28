import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Presidential Statue Research",
  description: "Research every single statue and make it presidential level of excellence where its all precision every word chosen and defined.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Navbar />
        <main className="flex-grow container mx-auto px-4 py-8">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}

/*
Research Sources:

HOLC Guide to Legislative Drafting
- Forms of legislation
- How Federal statutes are organized
- Organization within a bill
- General template for structuring content
- Amending statutes
- Use of particular legislative provisions
- Three important conventions
- Sources and additional information
*/