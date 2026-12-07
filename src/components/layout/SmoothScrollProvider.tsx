'use client'

import { LenisContext, ReactLenis } from 'lenis/react'
import type Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useIsTouch } from '@/lib/useIsTouch'
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion'
import type { LenisRef } from 'lenis/react'

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<LenisRef>(null)
  const pathname = usePathname()
  // На таче Lenis не монтируется вовсе — нативный скролл вместо него
  // При «уменьшить движение» в системе — тоже нативный скролл, без инерции
  const reducedMotion = usePrefersReducedMotion()
  const isTouch = useIsTouch() || reducedMotion

  useEffect(() => {
    if (isTouch) return
    function update(time: number) {
      // GSAP ticker: секунды → Lenis.raf(): миллисекунды
      lenisRef.current?.lenis?.raf(time * 1000)
    }
    gsap.ticker.add(update)
    return () => gsap.ticker.remove(update)
  }, [isTouch])

  // Пересчёт позиций ScrollTrigger после того, как раскладка устаканится. Без
  // этого триггеры кешируют стартовые точки на раннем кадре, а затем подгрузка
  // шрифтов/видео и раскрытие пинов (Практики/Публикации) сдвигают высоты секций. На
  // высоких/широких экранах накопленный сдвиг достаточен, чтобы reveal-триггеры
  // нижних секций (Контакты) промахнулись и остались невидимыми. Refresh НЕ зависит
  // от готовности Lenis — иначе на раннем маунте (lenis ещё null) не выполнится.
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh()
    document.fonts?.ready.then(refresh)
    window.addEventListener('load', refresh)
    // Догоняющие пересчёты: раскладка/шрифты могут устаканиться уже после load.
    const timers = [requestAnimationFrame(refresh), window.setTimeout(refresh, 600)]
    return () => {
      window.removeEventListener('load', refresh)
      cancelAnimationFrame(timers[0])
      window.clearTimeout(timers[1])
    }
  }, [])

  // Связка Lenis ↔ ScrollTrigger.update. Lenis появляется после первого коммита,
  // поэтому ждём его в микро-поллинге, а не читаем один раз (тогда был бы null).
  useEffect(() => {
    if (isTouch) return
    let raf = 0
    let attached: LenisRef['lenis'] | null = null
    const onScroll = () => ScrollTrigger.update()
    const attach = () => {
      const lenis = lenisRef.current?.lenis
      if (lenis) {
        attached = lenis
        lenis.on('scroll', onScroll)
      } else {
        raf = requestAnimationFrame(attach)
      }
    }
    attach()
    return () => {
      cancelAnimationFrame(raf)
      attached?.off('scroll', onScroll)
    }
  }, [isTouch])

  // При смене страницы: останавливаем Lenis на время fade-transition (300ms),
  // чтобы скролл не конфликтовал со снимком View Transitions API
  useEffect(() => {
    if (isTouch) return
    const lenis = lenisRef.current?.lenis
    if (!lenis) return
    lenis.stop()
    const id = setTimeout(() => lenis.start(), 350)
    return () => clearTimeout(id)
  }, [pathname, isTouch])

  // Экземпляр Lenis — в состояние провайдера: ref-колбэк вызывается при каждом
  // обновлении хэндла ReactLenis (создание/уничтожение экземпляра).
  const [lenis, setLenis] = useState<Lenis | undefined>(undefined)
  const setLenisRef = useCallback((handle: LenisRef | null) => {
    lenisRef.current = handle
    setLenis(handle?.lenis)
  }, [])
  const lenisContext = useMemo(
    () => (lenis ? { lenis, addCallback: () => {}, removeCallback: () => {} } : null),
    [lenis],
  )

  // Тач: без Lenis вовсе — нативный скролл, плавность якорей через
  // scroll-behavior:smooth в globals.css (см. useIsTouch/шаг 1 плана).
  // Lenis — соседом, а не обёрткой: isTouch становится известен только после
  // гидратации, и смена обёртки пересоздавала бы на телефонах всё дерево
  // страницы.
  //
  // Экземпляр раздаём своим LenisContext, а не через root-стор lenis/react:
  // стор подписывается в useEffect и теряет обновление, если компонент
  // смонтировался в том же коммите, в котором стор получил экземпляр. Так
  // контроллер стори оставался без Lenis, не мог его остановить, и скролл
  // трекпадом уезжал к «Практикам», а потом отскакивал обратно (03.12.2026).
  // Провайдер стоит всегда — дерево страницы не пересоздаётся.
  return (
    <>
      {/* anchors: клики по <a href="#..."> плавно скроллят к секции;
          высоту header компенсирует scroll-margin-top у секций (globals.css) */}
      {!isTouch && <ReactLenis root ref={setLenisRef} options={{ autoRaf: false, anchors: true }} />}
      <LenisContext.Provider value={lenisContext}>{children}</LenisContext.Provider>
    </>
  )
}
