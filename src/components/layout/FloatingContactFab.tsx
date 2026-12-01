'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Phone } from 'lucide-react'
import { STORY_STEP_EVENT } from '@/components/hero/useStoryController'
import { CONTACT_INFO } from '@/constants/content/contacts'
import { NAV_ITEMS } from '@/constants/nav'
import { useActiveSection } from '@/components/layout/useActiveSection'
import { useFormFocus } from '@/lib/useFormFocus'

const CONTACTS_INDEX = NAV_ITEMS.findIndex((item) => item.href.endsWith('#contacts'))

// Основной номер для звонка с плавающей кнопки: tel:+79137697337
const CALL_HREF = `tel:+${CONTACT_INFO.phone.replace(/\D/g, '')}`

// Плавающая круглая кнопка-трубка до 1280px (xl). Тап — сразу звонок на
// основной номер фирмы: заказчик 01.12.2026 согласовал плавающую кнопку
// «просто значком трубки»; к форме на телефоне ведёт пункт «Контакты» нижнего
// меню и кнопки обращения на страницах. Прячется, когда секция «Контакты» уже
// на экране (там те же телефоны), во время ввода в поле формы (клавиатура)
// и на первом экране главной — главная по просьбе заказчика остаётся
// лаконичной, без призыва на первом экране.
export function FloatingContactFab() {
  // NAV_ITEMS отдаём в useActiveSection нетронутым — он ищет секции по id
  const activeIndex = useActiveSection(NAV_ITEMS)
  const isFormFocused = useFormFocus()
  const isOnHero = useIsOnHero()
  const isHidden = isFormFocused || activeIndex === CONTACTS_INDEX || isOnHero

  return (
    <a
      href={CALL_HREF}
      aria-label={`Позвонить: ${CONTACT_INFO.phone}`}
      aria-hidden={isHidden}
      tabIndex={isHidden ? -1 : undefined}
      className={`btn-lime-fill xl:hidden fixed right-4 z-[89] flex items-center justify-center w-14 h-14 rounded-full transition-[transform,opacity] duration-200 ${
        isHidden ? 'translate-y-8 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
      }`}
      style={{ bottom: 'calc(3.5rem + env(safe-area-inset-bottom) + 0.75rem)' }}
    >
      <Phone className="w-6 h-6" aria-hidden />
    </a>
  )
}

// true, пока пользователь на героблоке. Стартуем с true — на первом кадре
// он всегда там, так кнопка не мигает видимой перед скрытием.
//
// Два источника: виден ли #hero (flow-постер или маркер первого экрана
// мобильной стори) и шаг стори. Пока стори заперта, страница стоит на нуле на
// ВСЕХ полках и маркер виден всегда — героем считается только шаг 0.
// #hero ищем на каждом пересчёте, а не один раз: при апгрейде flow → стори
// элемент пересоздаётся, observer на старом узле молчал бы.
function useIsOnHero(): boolean {
  const [isOnHero, setIsOnHero] = useState(true)
  const pathname = usePathname()

  useEffect(() => {
    let storyStep: number | null = null
    const update = () => {
      // Внутренние страницы (/cases/…, /practices/…) — героблока нет вообще
      const hero = document.getElementById('hero')
      if (!hero) return setIsOnHero(false)
      const r = hero.getBoundingClientRect()
      const visible = r.bottom > 0 && r.top < window.innerHeight
      setIsOnHero(visible && (storyStep === null || storyStep === 0))
    }
    const onStep = (e: Event) => {
      storyStep = (e as CustomEvent<{ step: number }>).detail.step
      update()
    }
    // Первый замер — кадром позже: разметка новой страницы уже в DOM
    const raf = requestAnimationFrame(update)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    window.addEventListener(STORY_STEP_EVENT, onStep)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      window.removeEventListener(STORY_STEP_EVENT, onStep)
    }
  }, [pathname])

  return isOnHero
}
