import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import { SmoothScrollProvider } from "@/components/layout/SmoothScrollProvider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { FloatingContactFab } from "@/components/layout/FloatingContactFab";
import { LeadSourceTracker } from "@/components/layout/LeadSourceTracker";
import { LogoIntro } from "@/components/ui/LogoIntro";
import { CursorFollower } from "@/components/ui/CursorFollower";
import { CookieConsent } from "@/components/legal/CookieConsent";
import "./globals.css";

// Единый шрифт сайта — Manrope. Google Fonts отдаёт диапазон 200–800,
// начертания 900 у Manrope нет — максимум ExtraBold 800 (font-black клампится
// к нему). Переменная замэплена в --font-heading и --font-body в globals.css.
const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-manrope-var",
  display: "swap",
});

// viewportFit: 'cover' обязателен — без него env(safe-area-inset-bottom) на
// iPhone равен 0, и нижнее меню/FAB встают вплотную к home indicator
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Шумская и партнёры — Юридическая компания",
  description:
    "Представляем интересы бизнеса и частного капитала в сложных судебных процессах",
  robots: { index: true, follow: true },
  openGraph: {
    title: "Шумская и партнёры — Юридическая компания",
    description:
      "Представляем интересы бизнеса и частного капитала в сложных судебных процессах",
    locale: "ru_RU",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={`${manrope.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        {/* Повторный заход в той же вкладке: оверлей интро прячем до первой
            отрисовки — иначе до гидратации на экране был бы пустой фон.
            suppressHydrationWarning у <html> — из-за этого атрибута. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(sessionStorage.getItem('logo-intro-played')||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.intro='played'}catch(e){}",
          }}
        />
      </head>
      <body className="min-h-full flex flex-col antialiased">
        <a
          href="#main"
          data-skip-link
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-[110] focus:rounded-full focus:bg-[var(--color-lime)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#1a2200]"
        >
          Перейти к содержимому
        </a>
        <LogoIntro />
        <CursorFollower />
        <LeadSourceTracker />
        <SmoothScrollProvider>
          <Header />
          {/* div, а не <main>: у каждой страницы свой <main> (двойной main
              был невалиден) */}
          <div id="main" className="flex-1">
            {children}
          </div>
          <Footer />
          <MobileBottomNav />
          <FloatingContactFab />
        </SmoothScrollProvider>
        <CookieConsent />
      </body>
    </html>
  );
}
