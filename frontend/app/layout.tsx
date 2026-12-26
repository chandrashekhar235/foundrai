import type { Metadata } from "next";
import { AuthProvider } from "../context/AuthContext";
import Providers from "@/components/Providers";
import IntroAnimation from "../components/IntroAnimation";
import "./globals.css";

export const metadata: Metadata = {
  title: "FoundrAI",
  description: "Your AI Co-Founder",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-[#0A0A0A] font-sans text-white">
        <Providers>
          <AuthProvider>
            <IntroAnimation />
            {children}
          </AuthProvider>
        </Providers>
      </body>
    </html>
  );
}
