/* Правовые документы заказчика (утверждены ИП Шумской А. С. 16.12.2026).
   Каждый документ — своя страница сайта с полным текстом (page) и кнопкой
   «Скачать оригинал» — присланный файл Word без изменений (href, лежит в
   public/docs). Форма, подвал и баннер cookie ведут на страницы.
   Новая редакция: заменить файл в public/docs (имя не менять) и пересобрать
   текст страниц — scripts/legal-docs/gen_ts.py. */

export interface LegalFile {
  // Страница документа на сайте
  page: string
  // Оригинал .docx
  href: string
  // Полное название документа
  title: string
  // Короткая подпись для подвала
  short: string
  // Имя, под которым файл сохранится у посетителя
  download: string
}

export const PRIVACY_POLICY_FILE: LegalFile = {
  page: '/privacy-policy',
  href: '/docs/privacy-policy.docx',
  title: 'Политика конфиденциальности',
  short: 'Политика конфиденциальности',
  download: 'Политика конфиденциальности.docx',
}

export const COOKIE_POLICY_FILE: LegalFile = {
  page: '/cookie-policy',
  href: '/docs/cookie-policy.docx',
  title: 'Политика в отношении обработки файлов cookie',
  short: 'Политика cookie',
  download: 'Политика cookie.docx',
}

export const PERSONAL_DATA_CONSENT_FILE: LegalFile = {
  page: '/personal-data-consent',
  href: '/docs/personal-data-consent.docx',
  title: 'Согласие на обработку персональных данных',
  short: 'Согласие на обработку персональных данных',
  download: 'Согласие на обработку персональных данных.docx',
}

export const MARKETING_CONSENT_FILE: LegalFile = {
  page: '/marketing-consent',
  href: '/docs/marketing-consent.docx',
  title: 'Согласие на получение информационной и рекламной рассылки',
  short: 'Согласие на рассылку',
  download: 'Согласие на получение рассылки.docx',
}

export const LEGAL_FILES: LegalFile[] = [
  PRIVACY_POLICY_FILE,
  COOKIE_POLICY_FILE,
  PERSONAL_DATA_CONSENT_FILE,
  MARKETING_CONSENT_FILE,
]

/* Ссылка на страницу документа в новой вкладке — заполненная форма не теряется */
export function legalPageLinkProps(doc: LegalFile) {
  return { href: doc.page, target: '_blank', rel: 'noopener noreferrer' } as const
}

export function legalFileBySlug(slug: string): LegalFile | undefined {
  return LEGAL_FILES.find((d) => d.page === '/' + slug)
}
