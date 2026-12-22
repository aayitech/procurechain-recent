import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { QueryProvider } from '@/lib/query-provider';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { ThemeInit } from '@/components/theme/ThemeInit';
import { PreferencesInit } from '@/components/theme/PreferencesInit';
import { AuthInit } from '@/components/theme/AuthInit';
import { CampaignAttributionInit } from '@/components/theme/CampaignAttributionInit';
import { OnboardingGuard } from '@/components/auth/OnboardingGuard';
import { GlobalSearch } from '@/components/layout/GlobalSearch';
import { LanguageProvider } from '@/components/i18n/LanguageProvider';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

const SITE_URL = 'https://www.procurechain.online';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'ProcureChain Intelligence Hub — AI-Powered Procurement Intelligence',
    template: '%s | ProcureChain Intelligence Hub',
  },
  description:
    'AI-powered procurement intelligence, market insights, and decision support. Live commodity prices, exchange rates, benchmarking, and calculators for procurement professionals.',
  openGraph: {
    title: 'ProcureChain Intelligence Hub',
    description: 'AI-Powered Procurement Intelligence, Market Insights & Decision Support',
    url: SITE_URL,
    siteName: 'ProcureChain Intelligence Hub',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ProcureChain Intelligence Hub',
    description: 'AI-Powered Procurement Intelligence, Market Insights & Decision Support',
  },
  robots: { index: true, follow: true },
};

// Runs before hydration so the light/dark choice is applied before first
// paint — otherwise a light-mode visitor would see a flash of dark theme.
const THEME_INIT_SCRIPT = `
(function() {
  try {
    var stored = localStorage.getItem('procurechain-theme');
    document.documentElement.dataset.theme = stored === 'light' ? 'light' : 'dark';
  } catch (e) {
    document.documentElement.dataset.theme = 'dark';
  }
})();
`;

const LANGUAGE_INIT_SCRIPT = `
(function() {
  try {
    var language = new URLSearchParams(window.location.search).get('lang');
    if (language !== 'fr' && language !== 'en') {
      try { language = localStorage.getItem('procurechain-language') || 'en'; }
      catch (e) { language = 'en'; }
    }
    // Browser translation can replace the French text nodes before hydration.
    if (language === 'fr') {
      document.documentElement.setAttribute('translate', 'no');
      var guard = document.createElement('meta');
      guard.name = 'google';
      guard.content = 'notranslate';
      guard.id = 'pc-french-copy';
      document.head.appendChild(guard);
    }
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className={`${inter.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: LANGUAGE_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        <QueryProvider>
          <LanguageProvider>
            <ThemeInit />
            <PreferencesInit />
            <AuthInit />
            <CampaignAttributionInit />
            <OnboardingGuard />
            <GlobalSearch />
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </LanguageProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
