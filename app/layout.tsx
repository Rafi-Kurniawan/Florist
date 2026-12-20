import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Playfair_Display } from 'next/font/google';
import './globals.css';
import { CartProvider } from '@/lib/cart';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ChatWidget from '@/components/ChatWidget';
import ScrollProgressBar from '@/components/ScrollProgressBar';
import PageTransition from '@/components/PageTransition';
import { getAdminWhatsApp } from '@/lib/whatsapp-server';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const playfairDisplay = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Florist & Hampers Studio — Rakit Sendiri, Harga Jelas, Tiba Tepat Waktu',
  description:
    'Toko online buket, hampers, dan kado custom. Temukan hadiah wisuda, ulang tahun, dan hampers acara dengan harga otomatis dan jadwal kirim terjamin.',
  openGraph: {
    title: 'Florist & Hampers Studio — Rakit Sendiri, Harga Jelas, Tiba Tepat Waktu',
    description: 'Pesan kado custom dan buket bunga eksklusif tanpa ribet.',
    url: 'http://localhost:3000',
    siteName: 'Florist & Hampers Studio',
    locale: 'id_ID',
    type: 'website',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const adminWhatsapp = await getAdminWhatsApp();

  return (
    <html lang="id" className={`${plusJakartaSans.variable} ${playfairDisplay.variable}`}>
      <body className="font-sans antialiased min-h-screen flex flex-col">
        <CartProvider>
          <ScrollProgressBar />
          <Navbar adminWhatsapp={adminWhatsapp} />
          <main className="flex-1">
            <PageTransition>{children}</PageTransition>
          </main>
          <Footer />
          <ChatWidget adminWhatsapp={adminWhatsapp} />
        </CartProvider>
      </body>
    </html>
  );
}