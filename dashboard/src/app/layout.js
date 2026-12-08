import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeContext";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#173a5e",
};

export const metadata = {
  title: {
    default: "Smart Campus Bus — Track Your Campus Bus in Real Time",
    template: "%s | Smart Campus Bus",
  },
  description:
    "Monitor campus buses in real time with GPS tracking, AI-verified occupancy status, route information, and estimated arrival times.",
  keywords: [
    "campus bus",
    "bus tracking",
    "real-time",
    "GPS",
    "occupancy",
    "university transport",
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
