import type { Metadata } from 'next';
import { Libre_Caslon_Display, Hanken_Grotesk, DM_Mono } from 'next/font/google';
import './globals.css';
import { LedgerProvider } from '@/context/LedgerContext';

const libreCaslonDisplay = Libre_Caslon_Display({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-caslon',
  display: 'swap',
});

const hankenGrotesk = Hanken_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-hanken',
  display: 'swap',
});

const dmMono = DM_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-dm-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'FreeRider Shield: Proof-of-Contribution Ledger',
  description:
    'Three-layer verification ledger and grading multiplier sheet for university group coursework.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${libreCaslonDisplay.variable} ${hankenGrotesk.variable} ${dmMono.variable}`}
    >
      <body>
        <LedgerProvider>{children}</LedgerProvider>
      </body>
    </html>
  );
}
