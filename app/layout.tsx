import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#065f46',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: 'PlotScope — Verified Real Estate Plots & Live Booking Marketplace',
  description:
    'Interactive Indian land plot marketplace with BookMyShow-style real-time plot locking, new project launch offers, historical satellite comparison, DTCP/RERA/Patta verification, and Buyer, Developer, and Admin portals.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'PlotScope',
  },
  icons: {
    icon: '/icons/icon-192x192.png',
    apple: '/icons/apple-touch-icon.png',
  },
  openGraph: {
    title: 'PlotScope — Verified Real Estate Plots & Live Booking Marketplace',
    description:
      'Explore DTCP and RERA approved land plots across India with real-time interactive plot locking, launch campaigns, historical satellite comparisons, and verified legal dossiers.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PlotScope — Verified Real Estate Plots & Live Booking Marketplace',
    description:
      'Explore DTCP and RERA approved land plots across India with real-time interactive plot locking, launch campaigns, and verified legal dossiers.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen bg-[#f8fafc] text-slate-900">
        {children}
      </body>
    </html>
  );
}
