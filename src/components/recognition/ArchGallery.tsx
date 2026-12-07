'use client'

import { useEffect, useRef } from 'react'

/* Герой «Признания»: бесконечный пролёт сквозь белую арочную галерею.

   Прототип заказчика (25.11.2026) — справа фото арок и колоннады. Делаем то же
   в языке сайта: белая архитектура, мягкий свет, лаймовая кромка и лаймовое
   свечение в глубине, как у плиты на главной. Рисуем на canvas: один слой,
   без тяжёлых видео и без десятков 3D-слоёв, туман и тени считаются по глубине.

   Мир: камера в начале координат, смотрит вдоль +d. Ось y — вниз. Арки стоят
   стенами поперёк взгляда через каждые GAP; проём — прямоугольник с полукругом
   сверху. Ряд арок едет на камеру, ближайшая проходит «сквозь» (её проём к
   этому моменту шире кадра) и незаметно возвращается в туман в конце галереи. */

const GAP = 1.7 // расстояние между арками
const COUNT = 10 // арок в ряду
const D_MIN = 0.18 // ближе — арка уже за камерой
const D_MAX = GAP * COUNT
const DEPTH = 0.5 // толщина стены (видна откосом проёма)
const R = 1 // полуширина проёма = радиус свода
const FLOOR = 1.55 // уровень пола (ниже глаза)
const SPRING = -0.35 // пята свода
const OFFSET_X = 0.42 // галерея правее оси взгляда — видим правые откосы
const SPEED = 0.32 // единиц мира в секунду

type RGB = [number, number, number]
const FOG: RGB = [247, 248, 244]
const FACE: RGB = [242, 242, 238]
const FACE_SHADE: RGB = [226, 227, 221]
const REVEAL: RGB = [206, 208, 200]
const REVEAL_DEEP: RGB = [188, 191, 182]
const LIME: RGB = [185, 230, 41]

const mix = (a: RGB, b: RGB, t: number) =>
  `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)})`

// 0 у камеры → 1 в конце галереи: сколько тумана подмешать
const fogAt = (d: number) => {
  const t = Math.min(1, Math.max(0, (d - 1.2) / (D_MAX - 1.6)))
  return Math.pow(t, 0.85)
}

export function ArchGallery({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let w = 0
    let h = 0
    let raf = 0
    let visible = true
    let phase = GAP * 0.35 // стартовый кадр: ближняя арка в удачном ракурсе
    let last = 0
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

    const draw = () => {
      if (!w || !h) return
      const f = Math.max(h * 1.05, w * 0.82) // фокус
      const vx = w * 0.4 // точка схода
      const vy = h * 0.42
      const sx = (x: number, d: number) => vx + (x * f) / d
      const sy = (y: number, d: number) => vy + (y * f) / d

      // Небо в конце галереи + лаймовое свечение в глубине
      ctx.fillStyle = mix(FOG, [255, 255, 255], 0.4)
      ctx.fillRect(0, 0, w, h)
      const gx = sx(OFFSET_X, D_MAX)
      const gy = sy((SPRING + FLOOR) / 2, D_MAX)
      const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(w, h) * 0.42)
      glow.addColorStop(0, 'rgba(185,230,41,0.26)')
      glow.addColorStop(0.35, 'rgba(185,230,41,0.08)')
      glow.addColorStop(1, 'rgba(185,230,41,0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, w, h)

      // Пол: от горизонта светлее к камере чуть темнее
      const horizon = vy
      const floor = ctx.createLinearGradient(0, horizon, 0, h)
      floor.addColorStop(0, mix(FOG, [255, 255, 255], 0.3))
      floor.addColorStop(1, 'rgb(225,226,220)')
      ctx.fillStyle = floor
      ctx.fillRect(0, horizon, w, h - horizon)

      // Контур проёма на глубине d (open — без линии по полу, для кромки)
      const hole = (d: number, open = false) => {
        const cx = sx(OFFSET_X, d)
        const r = (R * f) / d
        const top = sy(SPRING, d)
        const bottom = sy(FLOOR, d)
        ctx.moveTo(cx - r, bottom)
        ctx.lineTo(cx - r, top)
        ctx.arc(cx, top, r, Math.PI, 0)
        ctx.lineTo(cx + r, bottom)
        if (!open) ctx.closePath()
      }
      // Стена с проёмом: прямоугольник минус проём (evenodd)
      // Стена стоит на полу: ниже линии пола — уже пол перед ней
      const wallPath = (d: number) => {
        ctx.beginPath()
        ctx.rect(-2, -2, w + 4, Math.min(h + 2, sy(FLOOR, d)) + 2)
        hole(d)
      }
      const wall = (d: number, fill: string | CanvasGradient) => {
        wallPath(d)
        ctx.fillStyle = fill
        ctx.fill('evenodd')
      }

      // Арки от дальней к ближней (алгоритм художника)
      const ds: number[] = []
      for (let k = 0; k < COUNT; k++) {
        let d = (k * GAP - phase) % D_MAX
        if (d < 0) d += D_MAX
        ds.push(d + D_MIN)
      }
      ds.sort((a, b) => b - a)

      for (const d of ds) {
        const back = d + DEPTH
        const fogF = fogAt(d)
        const fogB = fogAt(back)

        // Тыльная грань — видна в проёме как откос; свод темнее пят
        const rv = ctx.createLinearGradient(0, sy(SPRING - R, back), 0, sy(FLOOR, back))
        rv.addColorStop(0, mix(REVEAL_DEEP, FOG, fogB))
        rv.addColorStop(0.5, mix(REVEAL, FOG, fogB))
        rv.addColorStop(1, mix(REVEAL, FOG, Math.min(1, fogB + 0.15)))
        wall(back, rv)

        // Лаймовая кромка по тыльному контуру проёма
        const lime = (1 - fogB) * 0.75
        if (lime > 0.02) {
          // Свечение — широкий полупрозрачный штрих под тонким (shadowBlur на
          // каждом кадре слишком дорог для слабых ноутбуков и телефонов)
          const line = Math.min(3, Math.max(0.6, (0.012 * f) / back))
          ctx.beginPath()
          hole(back, true)
          ctx.strokeStyle = `rgba(${LIME[0]},${LIME[1]},${LIME[2]},${lime * 0.22})`
          ctx.lineWidth = line * 4
          ctx.stroke()
          ctx.strokeStyle = `rgba(${LIME[0]},${LIME[1]},${LIME[2]},${lime})`
          ctx.lineWidth = line
          ctx.stroke()
        }

        // Лицевая грань: свет сверху-справа, к низу и влево гаснет
        const fx = sx(OFFSET_X, d)
        const face = ctx.createLinearGradient(fx + (1.6 * f) / d, sy(-2.2, d), fx - (2 * f) / d, sy(FLOOR, d))
        face.addColorStop(0, mix([252, 252, 249], FOG, fogF))
        face.addColorStop(0.55, mix(FACE, FOG, fogF))
        face.addColorStop(1, mix(FACE_SHADE, FOG, fogF))
        wall(d, face)

        // Тень у пола вдоль стены — арки «стоят», а не висят
        const fy = sy(FLOOR, d)
        const sh = ctx.createLinearGradient(0, fy - (0.25 * f) / d, 0, fy)
        sh.addColorStop(0, 'rgba(0,0,0,0)')
        sh.addColorStop(1, `rgba(60,64,56,${0.1 * (1 - fogF)})`)
        ctx.save()
        wallPath(d)
        ctx.clip('evenodd')
        ctx.fillStyle = sh
        ctx.fillRect(0, fy - (0.25 * f) / d, w, (0.25 * f) / d)
        ctx.restore()

        // Пол перед стеной: тень от неё, а в створе проёма — полоса света
        // из глубины галереи. Ближние стены потом перекроют всё, кроме проёма.
        const near = Math.max(D_MIN, d - 1.05)
        if (d - near > 0.2) {
          const y0 = Math.min(h + 2, sy(FLOOR, near))
          const fs = ctx.createLinearGradient(0, fy, 0, y0)
          fs.addColorStop(0, `rgba(70,74,64,${0.13 * (1 - fogF)})`)
          fs.addColorStop(1, 'rgba(70,74,64,0)')
          ctx.fillStyle = fs
          ctx.fillRect(0, fy, w, y0 - fy)

          const lit = ctx.createLinearGradient(0, fy, 0, y0)
          lit.addColorStop(0, `rgba(255,255,253,${0.85 * (1 - fogF)})`)
          lit.addColorStop(1, 'rgba(255,255,253,0)')
          ctx.fillStyle = lit
          ctx.beginPath()
          ctx.moveTo(sx(OFFSET_X - R * 0.92, d), fy)
          ctx.lineTo(sx(OFFSET_X + R * 0.92, d), fy)
          ctx.lineTo(sx(OFFSET_X + R * 1.25, near), y0)
          ctx.lineTo(sx(OFFSET_X - R * 0.55, near), y0)
          ctx.closePath()
          ctx.fill()
        }
      }

      // Мягкие лучи света поверх — как солнце в галерее на прототипе
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      const t = phase / GAP
      for (let i = 0; i < 3; i++) {
        const x0 = w * (0.55 + i * 0.16) + Math.sin(t * 0.6 + i) * w * 0.02
        const ray = ctx.createLinearGradient(x0, 0, x0 - w * 0.35, h)
        ray.addColorStop(0, 'rgba(255,255,255,0)')
        ray.addColorStop(0.5, `rgba(255,255,255,${0.16 - i * 0.04})`)
        ray.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = ray
        ctx.beginPath()
        ctx.moveTo(x0, 0)
        ctx.lineTo(x0 + w * 0.08, 0)
        ctx.lineTo(x0 - w * 0.27, h)
        ctx.lineTo(x0 - w * 0.35, h)
        ctx.closePath()
        ctx.fill()
      }
      ctx.restore()
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = rect.width
      h = rect.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw()
    }

    const tick = (now: number) => {
      raf = 0
      if (!visible || reduced.matches || document.hidden) return
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      phase = (phase + dt * SPEED) % D_MAX
      draw()
      raf = requestAnimationFrame(tick)
    }
    const start = () => {
      if (raf || !visible || reduced.matches || document.hidden) return
      last = 0
      raf = requestAnimationFrame(tick)
    }

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    // Герой ушёл из вида — не рисуем
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      start()
    })
    io.observe(canvas)
    const onVisibility = () => start()
    document.addEventListener('visibilitychange', onVisibility)
    const onReduced = () => {
      draw()
      start()
    }
    reduced.addEventListener('change', onReduced)

    resize()
    start()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      reduced.removeEventListener('change', onReduced)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden className={className} />
}
