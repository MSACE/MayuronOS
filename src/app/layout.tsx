import type { Metadata } from "next";
import { Silkscreen, Space_Grotesk, Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const silkscreen = Silkscreen({
  weight: ["400", "700"],
  variable: "--font-silkscreen",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-ndot",
  subsets: ["latin"],
  display: "swap",
});

const bricolageGrotesque = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "MayuronOS — Interactive Learning for Software Engineers",
    template: "%s · MayuronOS",
  },
  description:
    "A learning workspace for software engineers with explanations, interactive models, runnable examples, quizzes, and review prompts.",
  authors: [{ name: "Mayur Saini" }],
  creator: "Mayur Saini",
  publisher: "Mayur Saini",
  keywords: [
    "MayuronOS",
    "Mayur Saini",
    "software engineering education",
    "system design",
    "interactive learning",
    "3D concept models",
  ],
  openGraph: {
    type: "website",
    siteName: "MayuronOS",
    title: "MayuronOS — Interactive Learning for Software Engineers",
    description: "Explore complex software systems through guided reasoning, runnable code, 3D diagrams, and adaptive memory practice.",
    images: [{ url: "/og.png", width: 1729, height: 910, alt: "MayuronOS — Learn complex systems by working with them" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "MayuronOS — Interactive Learning for Software Engineers",
    description: "Explore complex software systems through guided reasoning, runnable code, 3D diagrams, and adaptive memory practice.",
    images: ["/og.png"],
  },
};

import { ThemeProvider } from "@/components/theme/theme-provider";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${silkscreen.variable} ${spaceGrotesk.variable} ${bricolageGrotesque.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans transition-colors duration-300">
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
