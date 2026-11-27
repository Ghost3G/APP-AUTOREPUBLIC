import type { Metadata, Viewport } from 'next';
import { Outfit } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/src/lib/authContext';
import { ThemeProvider } from '@/src/lib/themeContext';
import { LocaleProvider } from '@/src/lib/localeContext';
import { SiteCatalogProvider } from '@/src/lib/siteCatalog';
import { ToastProvider } from '@/components/ui/Toast';
import ThemeInit from '@/components/ThemeInit';
import InstallPrompt from '@/components/pwa/InstallPrompt';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'AUTO RECHANGE',
  description: 'Plateforme de gestion showroom et garage automobile',
  applicationName: 'AUTO RECHANGE',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'AUTO RECHANGE',
  },
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#082B5C',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={outfit.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-brand-canvas font-sans text-brand-heading antialiased">
        <ThemeInit />
        <ThemeProvider>
          <AuthProvider>
            <LocaleProvider>
              <SiteCatalogProvider>
              <ToastProvider>
                {children}
                <InstallPrompt />
              </ToastProvider>
              </SiteCatalogProvider>
            </LocaleProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
