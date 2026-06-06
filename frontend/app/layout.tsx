import type { Metadata } from 'next';
import { Outfit } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/src/lib/authContext';
import { ThemeProvider } from '@/src/lib/themeContext';
import { ToastProvider } from '@/components/ui/Toast';
import ThemeInit from '@/components/ThemeInit';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
});

export const metadata: Metadata = {
  title: 'AUTO REPUBLIC MANAGER',
  description: 'Plateforme de gestion showroom et garage automobile',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={outfit.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-brand-canvas font-sans text-brand-heading antialiased">
        <ThemeInit />
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>{children}</ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
