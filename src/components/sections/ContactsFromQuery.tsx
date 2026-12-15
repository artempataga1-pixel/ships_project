'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ContactsSection } from '@/components/sections/ContactsSection'

/* Страница «Контакты» читает ?practice= / ?product= / ?case= / ?from= в
   браузере, а не на сервере: сайт отдаётся готовыми HTML-файлами (статическая
   сборка для хостинга Reg.ru), серверного рендера на каждый запрос там нет.

   Справочники (слаг → название) собирает серверная страница и передаёт сюда
   пропсами — в клиентский бандл не тянем весь контент кейсов и практик. */

export interface ContactsLookups {
  // Только практики, чьё название входит в PRACTICE_OPTIONS (по ним валидирует обработчик)
  practices: Record<string, string>
  products: Record<string, string>
  cases: Record<string, string>
  partners: string[]
}

const FROM_PAGES: Record<string, { href: string; label: string }> = {
  cases: { href: '/cases', label: '← К кейсам' },
  publications: { href: '/publications', label: '← К публикациям' },
  recognition: { href: '/recognition', label: '← К признанию' },
}

export function ContactsBody({ backHref = '/', backLabel = '← На главную', initialPractice, initialMessage }: {
  backHref?: string
  backLabel?: string
  initialPractice?: string
  initialMessage?: string
}) {
  return (
    <>
      {/* pt под фиксированную шапку (h-12 до xl, h-16 с xl) плюс воздух:
          блок «Контактов» начинается фото-баннером, и вплотную под чёрной
          плашкой шапки он читался обрезанным. */}
      <div className="mx-auto max-w-[1440px] px-6 pt-20 sm:px-8 xl:pt-24">
        <Link
          href={backHref}
          className="btn-lime-fill inline-flex h-11 items-center justify-center rounded-md px-6 text-sm font-semibold"
        >
          {backLabel}
        </Link>
      </div>

      <div className="pt-10 md:pt-14">
        <ContactsSection initialPractice={initialPractice} initialMessage={initialMessage} standalone />
      </div>
    </>
  )
}

export function ContactsFromQuery({ lookups }: { lookups: ContactsLookups }) {
  const sp = useSearchParams()
  const practiceSlug = sp.get('practice') ?? ''
  const productSlug = sp.get('product') ?? ''
  const caseSlug = sp.get('case') ?? ''
  const from = sp.get('from') ?? ''

  const practiceTitle = lookups.practices[practiceSlug]
  const productTitle = lookups.products[productSlug]
  /* Пришёл с кейса («Обсудить похожую ситуацию») — название дела в описании,
     сотрудник сразу видит, какое дело узнал посетитель */
  const caseTitle = lookups.cases[caseSlug]
  const initialMessage = productTitle
    ? `Интересует: ${productTitle}`
    : caseTitle
      ? `Моя ситуация похожа на дело «${caseTitle}». `
      : ''

  let fromBack: { href: string; label: string } | undefined
  if (from.startsWith('partner-')) {
    const slug = from.slice('partner-'.length)
    if (lookups.partners.includes(slug)) fromBack = { href: `/partners/${slug}`, label: '← К партнёру' }
  } else {
    fromBack = FROM_PAGES[from]
  }

  /* Куда вернуть посетителя. Пришёл со страницы практики — возвращаем на неё,
     а не на главную: это единственное, что он на сайте открывал. */
  const backHref = caseTitle
    ? `/cases/${caseSlug}`
    : practiceTitle
      ? `/practices/${practiceSlug}`
      : (fromBack?.href ?? '/')
  const backLabel = caseTitle ? '← К кейсу' : practiceTitle ? '← К практике' : (fromBack?.label ?? '← На главную')

  return (
    <ContactsBody
      backHref={backHref}
      backLabel={backLabel}
      initialPractice={practiceTitle ?? ''}
      initialMessage={initialMessage}
    />
  )
}
