import { Geist, Inter, Montserrat } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import StorefrontShell from "@/components/storefront/storefront-shell"
import { cn } from "@/lib/utils";
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "SHAZZ Fashion | Wholesale & Retail",
  description: "All types of clothing. Wholesale and retail from SHAZZ Fashion.",
}

const geist = Geist({subsets:['latin'],variable:'--font-sans'})


// SHAZZ_HEADER_MONTSERRAT_FOOTER_INTER_V1
const montserrat = Montserrat({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-montserrat", display: "swap" })
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-inter", display: "swap" })


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased", "font-sans", geist.variable, montserrat.variable, inter.variable)}
    >
      <body>
        <ThemeProvider><StorefrontShell>{children}</StorefrontShell></ThemeProvider>
      </body>
    </html>
  )
}
