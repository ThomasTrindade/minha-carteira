import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Minha Carteira",
    template: "%s · Minha Carteira",
  },
  description: "Monitor da carteira de ações da B3",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <a href="#conteudo" className="skip-link">
          Ir para o conteúdo
        </a>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
