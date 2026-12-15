import type { MetadataRoute } from 'next'
import { IS_TEST_DOMAIN, SITE_URL } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  /* Пока сайт живёт на тестовом адресе Vercel, поисковикам его не показываем:
     иначе тестовый домен попадёт в индекс, а настоящий потом окажется
     «дублем». Как только задан NEXT_PUBLIC_SITE_URL с постоянным доменом,
     индексация включается сама. */
  if (IS_TEST_DOMAIN) {
    return { rules: { userAgent: '*', disallow: '/' } }
  }
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: '/api/',
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}

// Статическая сборка для Reg.ru (output: export) требует явного force-static
export const dynamic = 'force-static'
