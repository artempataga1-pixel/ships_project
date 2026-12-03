'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NAV_ITEMS } from '@/constants/nav'
import { useActiveSection } from '@/components/layout/useActiveSection'
import { handleStoryNavClick } from '@/components/hero/useStoryController'
import { useFormFocus } from '@/lib/useFormFocus'
import { useNavHref } from '@/lib/useContactsHref'
import { useClientNav } from '@/lib/useClientNav'

// Те же величины, что в LimelightNav — лампа той же формы/свечения
const LINK_PADDING_X = 32
const LAMP_MIN_WIDTH = 44

// Нижнее фиксированное меню до 1280px: все 8 пунктов, горизонтальный скролл
// с автоцентрированием активного и той же «лампой», что у десктопной LimelightNav.
// На главной живёт мобильная стори (MobileStoryScene): клики по пунктам
// перехватывает handleStoryNavClick — полки стори мгновенным прыжком, секции
// ниже — мягким выходом. Вне главной — обычный переход по href.
export function MobileBottomNav() {
  // NAV_ITEMS отдаём в useActiveSection нетронутым — он ищет секции по id из
  // href; подменённый «/contacts» без решётки сломал бы подсветку пункта.
  const activeIndex = useActiveSection(NAV_ITEMS)
  const navHref = useNavHref()
  const clientNav = useClientNav()
  // Во время ввода в поле формы iOS-клавиатура двигает fixed-элементы —
  // прячем меню, чтобы оно не наезжало на поля/кнопку отправки
  const isFormFocused = useFormFocus()
  const [lamp, setLamp] = useState<{ x: number; width: number } | null>(null)
  // Первый замер рисуем без transition — иначе лампа «переезжает» из нуля при загрузке
  const [isReady, setIsReady] = useState(false)
  const itemRefs = useRef<(HTMLLIElement | null)[]>([])
  const scrollerRef = useRef<HTMLDivElement | null>(null)

  useLayoutEffect(() => {
    if (activeIndex === null) return
    const el = itemRefs.current[activeIndex]
    if (!el) return

    const measure = () => setLamp({ x: el.offsetLeft, width: el.offsetWidth })
    measure()
    if (!isReady) requestAnimationFrame(() => setIsReady(true))

    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [activeIndex, isReady])

  // Автоцентрирование активного пункта в горизонтальном скроллере.
  // scrollTo, не scrollIntoView — последний в Safari дёргает вертикальный скролл страницы.
  useEffect(() => {
    if (activeIndex === null) return
    const scroller = scrollerRef.current
    const el = itemRefs.current[activeIndex]
    if (!scroller || !el) return
    scroller.scrollTo({
      left: el.offsetLeft - (scroller.clientWidth - el.offsetWidth) / 2,
      behavior: 'smooth',
    })
  }, [activeIndex])

  const lampWidth = lamp
    ? Math.max(lamp.width - LINK_PADDING_X, LAMP_MIN_WIDTH)
    : LAMP_MIN_WIDTH

  return (
    <nav
      aria-label="Основная навигация"
      aria-hidden={isFormFocused}
      className={`xl:hidden fixed inset-x-0 bottom-0 z-[90] isolate transform-gpu bg-[var(--color-bg)]/92 backdrop-blur-md border-t border-[var(--color-line)] transition-transform duration-200 ${
        isFormFocused ? 'translate-y-full pointer-events-none' : 'translate-y-0'
      }`}
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div ref={scrollerRef} className="overflow-x-auto no-scrollbar">
        <ul className="relative flex w-max items-center gap-1 px-3 h-14">
          {/* Лампа лежит внутри трека (не в фиксированной обёртке) — скроллится
              вместе с пунктами, отдельный пересчёт при горизонтальном скролле не нужен */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-0 top-0 h-[5px] rounded-full"
            style={{
              width: lampWidth,
              backgroundColor: 'var(--color-lime)',
              boxShadow:
                '0 0 10px var(--color-lime-glow), 0 0 20px var(--color-lime-soft)',
              transform: `translate(${
                lamp ? lamp.x + lamp.width / 2 - lampWidth / 2 : 0
              }px, -50%)`,
              opacity: activeIndex === null || lamp === null ? 0 : 1,
              transition: isReady
                ? 'transform 0.4s ease, width 0.4s ease, opacity 0.3s ease'
                : 'none',
            }}
          />
          {NAV_ITEMS.map((item, i) => (
            <li
              key={item.href}
              ref={(el) => {
                itemRefs.current[i] = el
              }}
            >
              {/* «Публикации», «Кейсы», «Контакты» вне главной — на свои страницы, остальные
                  пункты — прежними якорями главной. handleStoryNavClick на
                  адресе без решётки сам выходит в no-op. */}
              <a
                href={navHref(item.href)}
                onClick={(e) => {
                  handleStoryNavClick(e, item.href)
                  clientNav(e)
                }}
                className={`block whitespace-nowrap rounded-full px-4 py-3 text-sm font-medium transition-colors duration-200 ${
                  i === activeIndex ? 'text-[var(--color-text)]' : 'text-[#333333]'
                }`}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
