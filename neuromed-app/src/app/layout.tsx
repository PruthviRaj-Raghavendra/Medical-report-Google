import type { Metadata } from "next";
import { Inter, Orbitron } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NeuroMed | AI Diagnostics & Telemedicine",
  description: "Next-generation AI medical diagnostics powered by Mistral 7B.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <body
        className={`${inter.variable} ${orbitron.variable} font-sans min-h-screen bg-[#050810] text-[#ededed] antialiased overflow-x-hidden`}
      >
        {children}
      </body>
    </html>
  );
}
