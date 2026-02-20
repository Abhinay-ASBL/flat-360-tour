import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, DM_Sans } from 'next/font/google';
import '@photo-sphere-viewer/core/index.css';
import '@photo-sphere-viewer/markers-plugin/index.css';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-serif',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-sans',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#07080b',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://flat-360-tour.vercel.app'),
  title: 'Flat Virtual Tour — 360°',
  description:
    'Explore this stunning flat in an immersive 360° virtual tour. Walk through the Entry Hall, Living Room, and Kitchen with interactive info pins.',
  keywords: ['virtual tour', '360 tour', 'flat tour', 'apartment tour', 'interior tour', 'panorama', 'real estate'],
  authors: [{ name: 'Abhinay ASBL' }],
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    title: 'Flat Virtual Tour — 360°',
    description:
      'Explore this stunning flat in an immersive 360° virtual tour. Walk through every room with interactive info pins.',
    images: [{ url: '/images/LIVING ROOM.jpg' }],
    url: 'https://flat-360-tour.vercel.app',
    siteName: 'Flat Virtual Tour',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Flat Virtual Tour — 360°',
    description:
      'Immersive 360° walkthrough of a beautiful flat. Drag to look around, navigate between rooms, explore every corner.',
    images: ['/images/LIVING ROOM.jpg'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${cormorant.variable} ${dmSans.variable}`}>
        {children}
      </body>
    </html>
  );
}
