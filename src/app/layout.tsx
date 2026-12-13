import type { Metadata } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import AnalyticsTracker from '@/components/AnalyticsTracker';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
});

export const metadata: Metadata = {
  title: 'Los Once Nombres — Primera Radionovela Miteca | Asunción Mita',
  description:
    'Temporada 1: Palabra de Hombre. Gran Estreno este 12 de diciembre, todos los días a las 5:00 PM hora de Guatemala por el Canal Oficial de WhatsApp.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${playfair.variable}`}>
      <body className="min-h-screen flex flex-col font-sans selection:bg-carmesi-500 selection:text-white">
        <AnalyticsTracker />
        {children}
      </body>
    </html>
  );
}
