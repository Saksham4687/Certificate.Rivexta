import type { Metadata } from "next";
import { Cinzel, Montserrat, Playfair_Display } from "next/font/google";
import { ToastProvider } from "@/components/ui/ToastProvider";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-montserrat",
  display: "swap",
});

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-cinzel",
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Rivexta Technologies LLP — Certificate Portal",
    template: "%s | Rivexta Certificates",
  },
  description:
    "Official Smart Certificate Generation & Online Verification Platform operated by Rivexta Technologies LLP.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${montserrat.variable} ${cinzel.variable} ${playfairDisplay.variable}`}
    >
      <body className="min-h-screen antialiased selection:bg-[#1E78E0]/20 selection:text-[#062957]">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
