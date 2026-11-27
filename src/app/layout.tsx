import type { Metadata } from "next";
import { Anton, Archivo, Archivo_Black, Bebas_Neue, Oswald, Permanent_Marker, Rubik_Dirt, Special_Elite } from "next/font/google";
import type { ReactNode } from "react";
import Link from "next/link";
import { CartProvider } from "@/components/cart-provider";
import { FloatingSocialLinks } from "@/components/floating-social-links";
import { SiteHeader } from "@/components/site-header";
import { getInstagramUrl } from "@/lib/social";
import { getSiteContent } from "@/lib/site-content-data";
import "./globals.css";

const bebas = Bebas_Neue({ weight: "400", subsets: ["latin"], variable: "--font-bebas", display: "swap", preload: false });
const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton", display: "swap", preload: false });
const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald", display: "swap", preload: false });
const archivoBlack = Archivo_Black({ weight: "400", subsets: ["latin"], variable: "--font-archivo-black", display: "swap", preload: false });
const rubikDirt = Rubik_Dirt({ weight: "400", subsets: ["latin"], variable: "--font-rubik-dirt", display: "swap", preload: false });
const marker = Permanent_Marker({ weight: "400", subsets: ["latin"], variable: "--font-marker", display: "swap", preload: false });
const mono = Special_Elite({ weight: "400", subsets: ["latin"], variable: "--font-mono", display: "swap" });
const body = Archivo({ subsets: ["latin"], variable: "--font-body", display: "swap" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BASURA — Prohibido arrojar",
    template: "%s — BASURA",
  },
  description:
    "Recuperamos prendas, las intervenimos en comunidad y encontramos nuevas formas de habitar el mundo. Esto es BASURA.",
  openGraph: {
    title: "BASURA — Prohibido arrojar",
    description: "Emparchamos, creamos y encontramos nuevas formas de habitar el mundo.",
    locale: "es_AR",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const instagramUrl = getInstagramUrl();
  const { titleFont } = await getSiteContent();
  return (
    <html lang="es-AR" data-title-font={titleFont} className={`${bebas.variable} ${anton.variable} ${oswald.variable} ${archivoBlack.variable} ${rubikDirt.variable} ${marker.variable} ${mono.variable} ${body.variable}`}>
      <body>
        <CartProvider>
          <SiteHeader />
          <main>{children}</main>
          <FloatingSocialLinks />
          <footer className="site-footer">
            <div className="wrap footer-inner">
              <Link href="/" className="footer-mark" aria-label="BASURA, inicio">B!</Link>
              <p>RECUPERAR · INTERVENIR · COMPARTIR</p>
              <div className="footer-links">
                <Link href="/prohibido-arrojar-basura">PROHIBIDO ARROJAR BASURA</Link>
                <Link href="/emparchadas">EMPARCHADAS</Link>
                <Link href="/galeria">GALERÍA</Link>
                <Link href="/basura-es-movimiento">EL MOVIMIENTO</Link>
                {instagramUrl ? (
                  <a href={instagramUrl} target="_blank" rel="noreferrer">INSTAGRAM ↗</a>
                ) : <span>REDES OFICIALES / EN CONFIGURACIÓN</span>}
              </div>
              <span>LA PLATA, ARGENTINA / 2026</span>
            </div>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
