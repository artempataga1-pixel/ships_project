'use client'

import Script from 'next/script'
import { useEffect, useState } from 'react'
import { whenIntroDone } from '@/lib/introGate'
import { COOKIE_POLICY_FILE, legalPageLinkProps } from '@/constants/content/legal-files'

/* Баннер согласия на cookie — как его описывает Политика в отношении обработки
   файлов cookie (разд. 6) и Политика конфиденциальности (п. 12.4):
   «Принять все», «Только необходимые», «Настроить» с отдельным переключателем
   статистики; выбор меняется ссылкой «Настройки файлов cookie» в подвале.

   До согласия работают только технические записи. Статистика — Яндекс Метрика —
   подключается ТОЛЬКО после согласия и только если задан номер счётчика
   (NEXT_PUBLIC_YM_ID). Пока его нет, статистика на сайте не собирается вовсе.

   Выбор хранится в localStorage («Выбор в баннере cookie» — техническая запись
   из перечня п. 5.1 политики cookie) 12 месяцев, потом баннер спросит снова. */

const STORAGE_KEY = 'cookie-consent'
const MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000
export const COOKIE_SETTINGS_EVENT = 'cookie-settings:open'
const YM_ID = process.env.NEXT_PUBLIC_YM_ID

interface Choice {
  statistics: boolean
  savedAt: number
}

function readChoice(): Choice | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const c = JSON.parse(raw) as Choice
    if (typeof c.statistics !== 'boolean' || Date.now() - c.savedAt > MAX_AGE_MS) return null
    return c
  } catch {
    return null
  }
}

function saveChoice(statistics: boolean): Choice {
  const c = { statistics, savedAt: Date.now() }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(c))
  } catch {}
  return c
}

/* Отзыв согласия на статистику: удаляем записи Метрики, которые сайт может
   удалить сам (cookie на своём домене) */
function clearStatisticsCookies() {
  for (const name of ['_ym_uid', '_ym_d', '_ym_isad', '_ym_visorc']) {
    document.cookie = `${name}=; Max-Age=0; path=/`
    document.cookie = `${name}=; Max-Age=0; path=/; domain=.${location.hostname}`
  }
}

export function CookieConsent() {
  const [choice, setChoice] = useState<Choice | null>(null)
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState(false)
  const [statsToggle, setStatsToggle] = useState(false)

  useEffect(() => {
    const saved = readChoice()
    // eslint-disable-next-line react-hooks/set-state-in-effect -- разовое чтение localStorage при монтировании
    setChoice(saved)
    // Первый визит — показываем после лого-интро, чтобы не спорить с ним
    const cancel = saved ? () => {} : whenIntroDone(() => setOpen(true))
    const onOpen = () => {
      const current = readChoice()
      setStatsToggle(current?.statistics ?? false)
      setSettings(true)
      setOpen(true)
    }
    window.addEventListener(COOKIE_SETTINGS_EVENT, onOpen)
    return () => {
      cancel()
      window.removeEventListener(COOKIE_SETTINGS_EVENT, onOpen)
    }
  }, [])

  const decide = (statistics: boolean) => {
    const hadStats = choice?.statistics
    setChoice(saveChoice(statistics))
    setOpen(false)
    setSettings(false)
    if (hadStats && !statistics) {
      clearStatisticsCookies()
      // Уже загруженную Метрику не выгрузить — перезагрузка страницы её убирает
      if (YM_ID) window.location.reload()
    }
  }

  return (
    <>
      {YM_ID && choice?.statistics && (
        <Script id="yandex-metrika" strategy="afterInteractive">
          {`(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");ym(${Number(YM_ID)},"init",{clickmap:true,trackLinks:true,accurateTrackBounce:true});`}
        </Script>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="cookie-consent-title"
          className="fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-[95] mx-auto max-w-[560px] rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-5 shadow-[0_24px_70px_rgba(0,0,0,0.14)] sm:p-6 xl:bottom-6 xl:left-6 xl:right-auto xl:mx-0"
        >
          <p id="cookie-consent-title" className="font-heading text-base font-extrabold text-[var(--color-text)]">
            Мы используем файлы cookie
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
            Технические cookie нужны для работы сайта. Статистические помогают понять, как улучшить сайт, — их
            включаем только с вашего согласия. Подробнее — в{' '}
            <a {...legalPageLinkProps(COOKIE_POLICY_FILE)} className="underline underline-offset-2 hover:text-[var(--color-lime-ink)]">
              Политике в отношении обработки файлов cookie
            </a>
            .
          </p>

          {settings && (
            <div className="mt-4 space-y-3 rounded-[var(--radius-md)] bg-[var(--color-surface-soft)] p-4 text-sm">
              <label className="flex items-start justify-between gap-4">
                <span>
                  <span className="block font-semibold text-[var(--color-text)]">Технические (строго необходимые)</span>
                  <span className="text-[var(--color-muted)]">Работа сайта и запоминание вашего выбора. Всегда включены.</span>
                </span>
                <input type="checkbox" checked disabled className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-lime-ink)]" />
              </label>
              <label className="flex cursor-pointer items-start justify-between gap-4">
                <span>
                  <span className="block font-semibold text-[var(--color-text)]">Статистические</span>
                  <span className="text-[var(--color-muted)]">Посещаемость и работа сайта (Яндекс Метрика).</span>
                </span>
                <input
                  type="checkbox"
                  checked={statsToggle}
                  onChange={(e) => setStatsToggle(e.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[var(--color-lime-ink)]"
                />
              </label>
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {settings ? (
              <button
                type="button"
                onClick={() => decide(statsToggle)}
                className="btn-lime-fill inline-flex h-10 items-center rounded-md px-5 text-sm font-semibold"
              >
                Сохранить выбор
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => decide(true)}
                  className="btn-lime-fill inline-flex h-10 items-center rounded-md px-5 text-sm font-semibold"
                >
                  Принять все
                </button>
                <button
                  type="button"
                  onClick={() => decide(false)}
                  className="inline-flex h-10 items-center rounded-md border border-[var(--color-line)] bg-white px-4 text-sm font-semibold text-[var(--color-text)] hover:border-[var(--color-lime-ink)]"
                >
                  Только необходимые
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatsToggle(choice?.statistics ?? false)
                    setSettings(true)
                  }}
                  className="inline-flex h-10 items-center rounded-md px-3 text-sm font-semibold text-[var(--color-muted)] underline underline-offset-2 hover:text-[var(--color-text)]"
                >
                  Настроить
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}

/* Ссылка «Настройки файлов cookie» для подвала */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT))}
    >
      Настройки файлов cookie
    </button>
  )
}
