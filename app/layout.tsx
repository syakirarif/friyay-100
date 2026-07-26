import type { Metadata } from 'next';
import { Lilita_One, Barlow_Semi_Condensed } from 'next/font/google';
import './globals.css';

const lilita = Lilita_One({ variable: '--font-lilita', subsets: ['latin'], weight: '400' });
const barlow = Barlow_Semi_Condensed({
  variable: '--font-barlow',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'FriYAY 100',
  description: 'FriYAY 100 — survey says…',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${lilita.variable} ${barlow.variable}`}>
      <body>{children}</body>
    </html>
  );
}
