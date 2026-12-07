import type { Metadata } from 'next'
import Link from 'next/link'
import { ScrollTopOnLoad } from '@/components/ui/ScrollTopOnLoad'
import { ArchGallery } from '@/components/recognition/ArchGallery'
import { WordReveal } from '@/components/ui/WordReveal'
import { BlurText } from '@/components/ui/BlurText'
import { RevealOnScroll } from '@/components/ui/RevealOnScroll'
import { RecognitionBrowser, type RecognitionPartner } from '@/components/recognition/RecognitionBrowser'
import { SITE_URL } from '@/lib/site'

/* Страница «Признание» — все рейтинги фирмы и партнёров (прототип заказчика
   от 25.11.2026). Логика прототипа — от общего к частному; оформление — наше.
   Герой по прототипу: текст слева, справа — архитектура с арками; у нас это
   бесконечный пролёт сквозь белую галерею (ArchGallery), в духе главной. */

const INTRO =
  'Работа компании и её партнёров на протяжении многих лет отмечается ведущими российскими и международными юридическими рейтингами.'

export const metadata: Metadata = {
  title: 'Признание — Шумская и партнёры',
  description: INTRO,
  alternates: { canonical: `${SITE_URL}/recognition` },
}

/* Вкладки партнёров — в порядке прототипа */
const PARTNERS: RecognitionPartner[] = [
  { id: 'anna-shumskaya', name: 'Анна Шумская', role: 'Управляющий партнёр' },
  { id: 'maksim-posazhennikov', name: 'Максим Посаженников', role: 'Управляющий партнёр' },
]

/* Та же плотная белая панель, что у вводного текста /publications */
const PANEL_STYLE = {
  background: 'var(--color-surface)',
  borderColor: 'var(--color-line)',
  boxShadow: 'var(--shadow-card)',
} as const

export default function RecognitionPage() {
  return (
    <main className="relative min-h-svh bg-[var(--color-bg)]">
      <ScrollTopOnLoad />

      <section className="relative overflow-hidden">
        {/* Галерея: на десктопе — правая половина героя до края экрана, слева
            растворяется в фон; на мобиле — карточкой под текстом */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[52%] lg:block"
          style={{
            maskImage: 'linear-gradient(90deg, transparent 0%, #000 22%)',
            WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, #000 22%)',
          }}
        >
          <ArchGallery className="block h-full w-full" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1280px] px-6 pb-16 pt-24 sm:px-8 md:pb-24 lg:min-h-[640px] lg:pb-28">
          {/* scroll={false}: доводку до якоря делает HomeAnchorScroll главной */}
          <Link
            href="/#recognition"
            scroll={false}
            className="btn-lime-fill inline-flex h-11 items-center justify-center rounded-md px-6 text-sm font-semibold"
          >
            ← На главную
          </Link>

          <div className="lg:max-w-[600px]">
            <div className="mt-12 flex flex-wrap items-center gap-4 md:mt-14">
              <span className="inline-flex items-center gap-3 rounded-md border border-[var(--color-line)] bg-white px-4 py-2 font-heading text-[0.7rem] font-black uppercase tracking-[0.12em] text-[var(--color-text)]">
                Признание
                <i
                  aria-hidden
                  className="block h-[9px] w-[9px] rounded-[2px] bg-[var(--color-lime)]"
                  style={{ boxShadow: '0 0 12px var(--color-lime-glow)' }}
                />
              </span>
            </div>

            <WordReveal delay={0.3} waitForIntro>
              <h1 className="mt-8 max-w-[16ch] font-heading text-[clamp(1.9rem,5.2vw,4.25rem)] font-black leading-[1.02] tracking-[-0.03em] text-[var(--color-text)]">
                Профессиональное признание
              </h1>
            </WordReveal>

            <div
              className="relative mt-10 overflow-hidden rounded-[var(--radius-xl)] border p-6 sm:p-7 md:p-9"
              style={PANEL_STYLE}
            >
              <span
                aria-hidden
                className="pointer-events-none absolute left-0 top-[14%] h-[72%] w-[3px] bg-[var(--color-lime)]"
                style={{ boxShadow: '0 0 26px var(--color-lime-glow)' }}
              />
              <p className="text-[1.05rem] leading-relaxed text-[var(--color-text)] sm:text-lg md:text-xl md:leading-relaxed">
                {INTRO}
              </p>
            </div>
          </div>

          <div
            aria-hidden
            className="relative mt-10 h-[300px] overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-line)] sm:h-[380px] lg:hidden"
          >
            <ArchGallery className="block h-full w-full" />
          </div>
        </div>

        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] hidden h-28 lg:block"
          style={{ background: 'linear-gradient(180deg, transparent 0%, var(--color-bg) 100%)' }}
        />
      </section>

      <div className="relative mx-auto max-w-[1280px] px-6 pb-24 pt-6 sm:px-8 md:pb-32">
        <RecognitionBrowser partners={PARTNERS} />
      </div>

      <section className="relative mx-auto max-w-[1280px] px-6 pb-28 sm:px-8 md:pb-36">
        <div className="relative overflow-hidden rounded-[var(--radius-xl)] border p-9 md:p-12" style={PANEL_STYLE}>
          <span
            aria-hidden
            className="pointer-events-none absolute right-0 top-[14%] h-[72%] w-[4px] bg-[var(--color-lime)]"
            style={{ boxShadow: '0 0 30px var(--color-lime-glow)' }}
          />
          <BlurText delay={0.1}>
            <h2 className="max-w-[24ch] font-heading text-[clamp(1.5rem,3vw,2.25rem)] font-black leading-[1.1] tracking-[-0.02em] text-[var(--color-text)]">
              Обсудим вашу задачу
            </h2>
          </BlurText>
          <RevealOnScroll delay={0.45} y={20} duration={0.7} blur={10}>
            <p className="mt-5 max-w-[58ch] text-base leading-relaxed text-[var(--color-muted)] md:text-lg">
              Опишите ситуацию — оценим риски и предложим порядок действий.
            </p>
          </RevealOnScroll>
          <RevealOnScroll delay={0.65} y={20} duration={0.7} blur={10}>
            <Link
              href="/contacts?from=recognition"
              className="btn-lime-fill btn-lime-breathe mt-9 inline-flex h-12 items-center justify-center rounded-md px-7 text-sm font-semibold"
            >
              Обсудить задачу
            </Link>
          </RevealOnScroll>
        </div>
      </section>
    </main>
  )
}
