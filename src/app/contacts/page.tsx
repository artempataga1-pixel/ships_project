import type { Metadata } from 'next'
import { Suspense } from 'react'

import { ContactsBody, ContactsFromQuery, type ContactsLookups } from '@/components/sections/ContactsFromQuery'
import { ScrollTopOnLoad } from '@/components/ui/ScrollTopOnLoad'
import { PRACTICE_OPTIONS } from '@/constants/content/contacts'
import { PRODUCTS } from '@/constants/content/products'
import { CASE_STUDIES } from '@/constants/content/case-studies'
import { PRACTICE_ITEMS } from '@/constants/content/practices'
import { getPartnersWithProfile } from '@/lib/content'
import { SITE_URL } from '@/lib/site'

/* ── ОТДЕЛЬНАЯ СТРАНИЦА «КОНТАКТЫ» ────────────────────────────────────────

   Зачем она есть. Кнопки «Обсудить задачу» на страницах практик и кейсов
   раньше вели на /?practice=<slug>#contacts — то есть на ПОЛНУЮ загрузку
   главной. Замер прод-билда: 9 511 КБ трафика (из них 9 423 КБ — три ролика
   сторибука), интро-логотип, пересборка GSAP-пинов и только потом доводка
   скролла на 14 438 px вниз. Ради формы на пять полей. Здесь тот же блок
   отдаётся сам по себе, без сторибука.

   Блок НЕ скопирован, а переиспользован: <ContactsSection/> самодостаточен
   (собственный фон, изолированный CSS .pb-contact, фиксированный аспект
   1537/1023), поэтому выглядит здесь ровно так же, как на главной, и
   правится в одном месте.

   Заявка уходит в тот же /api/contact (почта и/или Telegram): роут глобальный и от
   страницы-отправителя не зависит. Единственная связка — значение
   «Направление» обязано посимвольно совпасть с PRACTICE_OPTIONS, по нему
   роут валидирует заявку; сверку делаем прямо здесь, ниже. */

/* Справочники для ContactsFromQuery: слаг → название. Параметры адреса
   читаются уже в браузере (статическая сборка, см. ContactsFromQuery). */
function buildLookups(): ContactsLookups {
  const practices: Record<string, string> = {}
  for (const option of PRACTICE_OPTIONS) {
    const practice = PRACTICE_ITEMS.find((p) => p.title === option)
    if (practice) practices[practice.slug] = practice.title
  }
  return {
    practices,
    products: Object.fromEntries(PRODUCTS.map((item) => [item.slug, item.title])),
    cases: Object.fromEntries(CASE_STUDIES.map((item) => [item.slug, item.title])),
    partners: getPartnersWithProfile().flatMap((m) => (m.slug ? [m.slug] : [])),
  }
}

export const metadata: Metadata = {
  title: 'Контакты — Шумская и партнёры',
  description:
    'Оставьте заявку — оценим риски по вашей ситуации и предложим порядок действий. Телефон, почта и адрес юридической компании «Шумская и партнёры».',
  // Абсолютный URL: metadataBase в проекте не задан, относительный путь дал бы
  // предупреждение сборки и неверный canonical.
  alternates: { canonical: `${SITE_URL}/contacts` },
}

export default function ContactsPage() {
  return (
    <main className="relative bg-[var(--color-bg)]">
      <ScrollTopOnLoad />
      {/* Пока браузер не прочитал адрес — форма без предзаполнения */}
      <Suspense fallback={<ContactsBody />}>
        <ContactsFromQuery lookups={buildLookups()} />
      </Suspense>
    </main>
  )
}
