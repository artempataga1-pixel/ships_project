'use client'

import { usePathname, useRouter } from 'next/navigation'

/* Пункты меню (шапка, футер, нижнее мобильное меню) и «Связаться» — обычные
   <a>, чтобы якорные клики на главной перехватывали Lenis и контроллер стори.
   Но переход с одной страницы на другую по такому <a> — полная перезагрузка
   сайта: заново HTML, скрипты, гидратация (на телефоне — секунды «подвисания»).

   Этот обработчик переводит переходы между страницами на роутер Next
   (как у карточек и кнопок разделов). Не трогает:
   — клики с модификаторами (новая вкладка) и уже обработанные (стори);
   — якоря на текущей странице — их ведёт Lenis / HomeAnchorScroll;
   — якоря главной «/#id» с других страниц — там нужна полная загрузка со
     своей логикой посадки (HomeAnchorScroll, режим 1). */
export function useClientNav() {
  const router = useRouter()
  const pathname = usePathname()

  return (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const href = e.currentTarget.getAttribute('href') ?? ''
    if (!href.startsWith('/') || href.startsWith('//')) return
    const url = new URL(href, window.location.href)
    if (url.pathname === pathname) return
    if (url.pathname === '/' && url.hash) return
    e.preventDefault()
    router.push(url.pathname + url.search + url.hash)
  }
}
