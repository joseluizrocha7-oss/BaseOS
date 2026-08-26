import type { Metadata } from "next";
import { MARCA } from "@/lib/marca";
import { Inter, Geist } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_URL_BASE ?? "https://crm.amilspsaude.com.br",
  ),
  title: MARCA.titulo,
  description: MARCA.descricao,
  // Painel interno: nao deve aparecer em busca nem em resposta de IA.
  robots: { index: false, follow: false },
  // O link do painel circula em WhatsApp entre a equipe. Sem isto, o preview
  // mostra o icone padrao da hospedagem, que nao diz de quem e o sistema.
  openGraph: {
    type: "website",
    siteName: MARCA.titulo,
    title: MARCA.titulo,
    description: MARCA.descricao,
    locale: "pt_BR",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: MARCA.titulo }],
  },
  twitter: {
    card: "summary_large_image",
    title: MARCA.titulo,
    description: MARCA.descricao,
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={cn("font-sans", geist.variable)}>
      <body className={`${inter.variable} antialiased font-sans`} suppressHydrationWarning>
        {children}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
