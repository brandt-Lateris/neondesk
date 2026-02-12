import { Space_Grotesk, Inter, JetBrains_Mono } from 'next/font/google';
import '../styles/globals.css';
import Header from '../components/Header';
import SessionProvider from '../components/SessionProvider';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata = {
  title: 'NeonDesk - Co-Working Space Booking',
  description: 'Book your perfect workspace at NeonDesk - premium co-working spaces with a futuristic vibe.',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-body bg-bg-primary text-text-primary min-h-screen">
        <SessionProvider>
          <Header />
          <main className="min-h-screen-content">{children}</main>
        </SessionProvider>
      </body>
    </html>
  );
}
