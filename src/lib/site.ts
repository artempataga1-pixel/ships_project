// Домен ещё не выбран заказчиком — до подтверждения используем адрес
// текущего Vercel-деплоя, переопределить можно через NEXT_PUBLIC_SITE_URL.
export const SITE_URL =
  (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://project-yuriki.vercel.app').replace(/\/$/, '')

// Тестовый адрес (*.vercel.app) — сайт закрыт от индексации (robots.ts,
// заголовок X-Robots-Tag в next.config.ts)
export const IS_TEST_DOMAIN = /\.vercel\.app$/.test(new URL(SITE_URL).hostname)
