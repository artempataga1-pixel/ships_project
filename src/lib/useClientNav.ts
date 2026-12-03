'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'

/* Отдельные страницы разделов из меню. У next/link предзагрузка встроена,
   у наших <a> её нет — без неё первый переход ждал данные страницы из сети
   (на живом сайте до ~1,5 с вместо ~0,4 с). */
const SECTION_PAGES = ['/cases', '/publications', '/recognition', '/contacts']

/* Тихая предзагрузка разделов меню, когда браузер свободен — после того как
   страница открылась и отыграла первые анимации. Вызывается один раз, в шапке. */
export function usePrefetchSectionPages() {
  const router = useRouter()
  useEffect(() => {
    const run = () => SECTION_PAGES.forEach((href) => router.prefetch(href))
    // Safari до 18 не знает requestIdleCallback — там обычный таймер
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(run, { timeout: 4000 })
      return () => window.cancelIdleCallback(id)
    }
    const t = setTimeout(run, 2500)
    return () => clearTimeout(t)
  }, [router])
}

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
