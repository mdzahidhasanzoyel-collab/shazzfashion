import { Geist, Inter, Montserrat, Outfit } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import StorefrontShell from "@/components/storefront/storefront-shell"
import { cn } from "@/lib/utils";
import type { Metadata } from "next"

const siteUrl = "https://shazzfashion.com"
const siteTitle = "SHAZZ Fashion | Wholesale & Retail"
const siteDescription = "All types of clothing. Wholesale and retail from SHAZZ Fashion."
const logoUrl = `${siteUrl}/shazz-logo.jpg`

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "SHAZZ Fashion",
  url: siteUrl,
  logo: logoUrl,
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteTitle,
  description: siteDescription,
  icons: {
    icon: logoUrl,
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "SHAZZ Fashion",
    title: siteTitle,
    description: siteDescription,
    images: [
      {
        url: logoUrl,
        width: 1254,
        height: 1254,
        alt: "SHAZZ Fashion logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: [logoUrl],
  },
}

const geist = Geist({subsets:['latin'],variable:'--font-sans'})


// SHAZZ_HEADER_MONTSERRAT_FOOTER_INTER_V1
const montserrat = Montserrat({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-montserrat", display: "swap" })
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-inter", display: "swap" })
const outfit = Outfit({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-outfit", display: "swap" })


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased", "font-sans", geist.variable, montserrat.variable, inter.variable, outfit.variable)}
    >
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <ThemeProvider><StorefrontShell>{children}</StorefrontShell></ThemeProvider>
      </body>
    </html>
  )
}
