/* Правовые документы заказчика (утверждены ИП Шумской А. С. 16.12.2026).
   По просьбе заказчика ссылки ведут прямо на присланные файлы Word — они
   лежат в public/docs без изменений. Новая редакция = замена файла там же
   (имя файла не менять, на него ссылаются форма, подвал и баннер cookie).
   Старые адреса страниц (/privacy-policy и др.) переадресуются на файлы:
   deploy/regru/.htaccess и redirects() в next.config.ts. */

export interface LegalFile {
  href: string
  // Полное название документа
  title: string
  // Короткая подпись для подвала
  short: string
  // Имя, под которым файл сохранится у посетителя
  download: string
}

export const PRIVACY_POLICY_FILE: LegalFile = {
  href: '/docs/privacy-policy.docx',
  title: 'Политика конфиденциальности',
  short: 'Политика конфиденциальности',
  download: 'Политика конфиденциальности.docx',
}

export const COOKIE_POLICY_FILE: LegalFile = {
  href: '/docs/cookie-policy.docx',
  title: 'Политика в отношении обработки файлов cookie',
  short: 'Политика cookie',
  download: 'Политика cookie.docx',
}

export const PERSONAL_DATA_CONSENT_FILE: LegalFile = {
  href: '/docs/personal-data-consent.docx',
  title: 'Согласие на обработку персональных данных',
  short: 'Согласие на обработку персональных данных',
  download: 'Согласие на обработку персональных данных.docx',
}

export const MARKETING_CONSENT_FILE: LegalFile = {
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

/* Атрибуты ссылки на документ: в новой вкладке (не теряется заполненная
   форма — iPhone открывает .docx просмотром в той же вкладке) и с понятным
   именем файла при скачивании */
export function legalFileLinkProps(doc: LegalFile) {
  return {
    href: doc.href,
    download: doc.download,
    target: '_blank',
    rel: 'noopener noreferrer',
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  } as const
}
