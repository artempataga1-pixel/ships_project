'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'

// Кастомный курсор: лаймовое кольцо вокруг системного курсора, которое
// увеличивается над ссылками и кнопками. Только десктоп с мышью (xl, 1280px+,
// и точный указатель) — на тач-устройствах своего курсора нет.
//
// Декабрь 2026: кольцо «очень медленно двигалось» — догоняло мышь с
// коэффициентом 0.1 за кадр (~0.4 с до точки) и вдобавок каждый кадр
// перерисовывало React-компонент. Теперь:
// • позиция пишется прямо в transform (без React-рендера и без left/top,
//   которые дёргают раскладку);
// • сглаживание по времени, а не по кадрам: TIME_CONSTANT_MS ≈ 35 мс — кольцо
//   идёт почти вплотную за курсором, но без дрожи, одинаково на 60 и 120 Гц;
// • цикл анимации засыпает, когда кольцо догнало мышь, и просыпается на
//   следующем движении — в покое процессор не тратится;
// • наведение определяется делегированием (pointerover/closest), поэтому
//   работает и для элементов, появившихся после загрузки страницы.
const TIME_CONSTANT_MS = 35
const INTERACTIVE = 'a, button, [role="button"], input, textarea, select, label, summary'
const DESKTOP_QUERY = '(min-width: 1280px) and (hover: hover) and (pointer: fine)'

function subscribeDesktopQuery(callback: () => void) {
  const mq = window.matchMedia(DESKTOP_QUERY)
  mq.addEventListener('change', callback)
  return () => mq.removeEventListener('change', callback)
}

function getIsDesktopSnapshot() {
  return window.matchMedia(DESKTOP_QUERY).matches
}

export function CursorFollower() {
  const isDesktop = useSyncExternalStore(subscribeDesktopQuery, getIsDesktopSnapshot, () => false)

  return isDesktop ? <CursorFollowerInner /> : null
}

function CursorFollowerInner() {
  const ringRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const ring = ringRef.current
    const dot = dotRef.current
    if (!ring || !dot) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const target = { x: 0, y: 0 }
    const pos = { x: 0, y: 0 }
    let hovering = false
    let visible = false
    let raf = 0
    let last = 0

    const draw = () => {
      ring.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`
    }

    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 64) : 16
      last = now
      const k = reduceMotion ? 1 : 1 - Math.exp(-dt / TIME_CONSTANT_MS)
      pos.x += (target.x - pos.x) * k
      pos.y += (target.y - pos.y) * k
      draw()
      if (Math.abs(target.x - pos.x) < 0.1 && Math.abs(target.y - pos.y) < 0.1) {
        pos.x = target.x
        pos.y = target.y
        draw()
        raf = 0
        last = 0
        return
      }
      raf = requestAnimationFrame(tick)
    }

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      target.x = e.clientX
      target.y = e.clientY
      if (!visible) {
        // первое появление — сразу в точке курсора, без «прилёта» из угла
        visible = true
        pos.x = target.x
        pos.y = target.y
        draw()
        ring.style.opacity = '1'
      }
      wake()
    }

    const setHover = (on: boolean) => {
      if (on === hovering) return
      hovering = on
      dot.style.transform = `translate(-50%, -50%) scale(${on ? 1.55 : 1})`
    }

    const onOver = (e: PointerEvent) => {
      const el = e.target instanceof Element ? e.target.closest(INTERACTIVE) : null
      setHover(Boolean(el))
    }

    const onLeaveWindow = (e: MouseEvent) => {
      if (!e.relatedTarget) {
        visible = false
        ring.style.opacity = '0'
      }
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerover', onOver, { passive: true })
    document.addEventListener('mouseout', onLeaveWindow)

    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerover', onOver)
      document.removeEventListener('mouseout', onLeaveWindow)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    // Внешний слой — только позиция (меняется каждый кадр, без перехода),
    // внутренний — вид кольца и плавное увеличение над ссылками
    <div
      ref={ringRef}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[101]"
      style={{ opacity: 0, transition: 'opacity 0.2s ease', willChange: 'transform' }}
    >
      <div
        ref={dotRef}
        className="rounded-full border-[2.5px]"
        style={{
          width: 28,
          height: 28,
          borderColor: 'var(--color-lime)',
          boxShadow: '0 0 10px 2px rgba(216, 200, 168, 0.5)',
          transform: 'translate(-50%, -50%) scale(1)',
          transition: 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    </div>
  )
}
