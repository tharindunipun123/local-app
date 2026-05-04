import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import Navbar from "@/components/layout/Navbar";
import { Toaster } from "react-hot-toast";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "LOCAL APP - Sri Lanka Super Application",
  description: "Sri Lanka's first fintech super application - Events, Wallet, Loyalty, Lottery & More",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Toaster position="top-right" toastOptions={{
            duration: 4000,
            style: { background: 'var(--card-bg)', color: 'var(--foreground)', border: '1px solid var(--border)' },
          }} />
        </AuthProvider>
      </body>
    </html>
  );
}
