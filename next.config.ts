import type { NextConfig } from "next";

/* STATIC_EXPORT=1 — сборка готовыми HTML-файлами для хостинга Reg.ru (там нет
   Node.js): scripts/build-regru.sh. Заголовки и редиректы ниже в такой сборке
   не работают — их дублирует deploy/regru/.htaccess, картинки отдаются как
   есть, а форму заявок принимает deploy/regru/api/contact.php. */
const STATIC_EXPORT = process.env.STATIC_EXPORT === '1'

const nextConfig: NextConfig = {
  ...(STATIC_EXPORT ? { output: 'export' as const } : {}),
  experimental: {
    viewTransition: true,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    // В Next 16 список обязателен. 90 — для портретов партнёров (крупно на
    // персональной странице, на 75 лицо заметно мылится).
    qualities: [75, 90],
    unoptimized: STATIC_EXPORT,
  },
  /* Кеш для тяжёлой статики.

     По умолчанию Next отдаёт файлы из public/ с «Cache-Control: public,
     max-age=0». На видео это стоит дорого: <video preload="auto"> шлёт два
     параллельных range-запроса (замер: story1/2/3 уходят по два раза в ОДНУ
     миллисекунду, оба «206 bytes=0-»), и второй, не имея права взяться из
     кеша, качает файл целиком повторно. На главной это 4 731 КБ впустую при
     каждом заходе.

     Не immutable и не год: ролики на проекте переснимают, не меняя имени
     файла (story1.mp4 переснят 18.08.2026) — вечный кеш оставил бы у людей
     старую версию. Сутки жёсткого кеша + неделя stale-while-revalidate:
     дубль уходит, повторный заход бесплатен, обновление доезжает за день. */
  ...(STATIC_EXPORT ? {} : { headers, redirects }),
};

async function headers() {
    /* Тестовый адрес Vercel не индексируется (см. src/lib/site.ts) */
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://project-yuriki.vercel.app'
    const isTestDomain = /\.vercel\.app$/.test(new URL(siteUrl).hostname)
    return [
      /* Базовая защита: сайт нельзя встроить во фрейм на чужой странице
         (форма с согласием на ПДн), браузер не угадывает типы файлов,
         чужим сайтам уходит только домен, без пути */
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          ...(isTestDomain ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] : []),
        ],
      },
      {
        source: '/video/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      {
        source: '/contact-assets/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
    ]
}

/* Шаг 1.5: раздел «Практики» переехал с шести выдуманных направлений на пять
     реальных практик заказчика. Старые слаги проиндексированы и могут быть в
     чужих ссылках — отдаём 301 на ближайшее по смыслу новое направление.
     Уголовная защита и IP отдельными практиками у фирмы не идут — эти два
     ведём на раздел «Практики» целиком. */
async function redirects() {
    return [
      /* Правовые документы — файлы Word заказчика (legal-docs.ts) */
      { source: '/privacy-policy', destination: '/docs/privacy-policy.docx', permanent: true },
      { source: '/cookie-policy', destination: '/docs/cookie-policy.docx', permanent: true },
      { source: '/personal-data-consent', destination: '/docs/personal-data-consent.docx', permanent: true },
      { source: '/marketing-consent', destination: '/docs/marketing-consent.docx', permanent: true },
      { source: '/practices/bankruptcy', destination: '/practices/bankrotstvo', permanent: true },
      { source: '/practices/corporate-law', destination: '/practices/korporativnoe-pravo', permanent: true },
      { source: '/practices/arbitration', destination: '/practices/sudebnye-spory', permanent: true },
      { source: '/practices/tax', destination: '/practices/sudebnye-spory', permanent: true },
      { source: '/practices/criminal-defense', destination: '/#practices', permanent: true },
      { source: '/practices/ip-brands', destination: '/#practices', permanent: true },
      /* Бывшие демо-кейсы главной (выдуманные дела, удалены): ссылки на них
         могли разойтись — ведём на блок «Кейсы» с настоящими делами. */
      { source: '/cases/zashchita-developera', destination: '/cases', permanent: true },
      { source: '/cases/mezhdunarodnyy-arbitrazh', destination: '/cases', permanent: true },
      { source: '/cases/subsidiarnaya-otvetstvennost', destination: '/cases', permanent: true },
      { source: '/cases/nalogovyy-spor', destination: '/cases', permanent: true },
    ]
}

export default nextConfig;
