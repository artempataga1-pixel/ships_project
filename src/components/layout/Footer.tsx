'use client'

import Link from 'next/link'
import Image from 'next/image'
import { NAV_ITEMS } from '@/constants/nav'
import { CONTACT_INFO } from '@/constants/content/contacts'
import { handleStoryNavClick } from '@/components/hero/useStoryController'
import { useNavHref } from '@/lib/useContactsHref'
import { useClientNav } from '@/lib/useClientNav'
import { CookieSettingsButton } from '@/components/legal/CookieConsent'

/* Правовые документы (заказчик, 16.12.2026) — в подвале каждой страницы */
const LEGAL_LINKS: [string, string][] = [
  ['/privacy-policy', 'Политика конфиденциальности'],
  ['/cookie-policy', 'Политика cookie'],
  ['/personal-data-consent', 'Согласие на обработку персональных данных'],
  ['/marketing-consent', 'Согласие на рассылку'],
  ['/terms', 'Пользовательское соглашение'],
]

export function Footer() {
  // Вне главной «Публикации», «Кейсы» и «Контакты» — на свои страницы
  const navHref = useNavHref()
  const clientNav = useClientNav()
  return (
    <footer className="border-t border-[var(--color-line)] bg-[var(--color-surface-soft)] pb-[calc(3.5rem+env(safe-area-inset-bottom))] xl:pb-0">
      <div className="max-w-[1440px] mx-auto px-8 py-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-3 sm:gap-12">
          {/* Лого + описание. Иконки соцсетей (Twitter, Telegram, «Официальный
              сайт») вели на href="#" — убраны по аудиту 05.11.2026: Twitter фирма
              не ведёт, Telegram-канал ещё не утверждён. */}
          <div className="flex flex-col gap-4">
            <Link href="/" aria-label="На главную">
              <Image
                src="/images/logo.svg"
                alt="Шумская и партнёры"
                width={227}
                height={32}
              />
            </Link>
            <p
              className="text-sm text-[var(--color-muted)] leading-relaxed"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              Шумская и партнёры<br />
              Юридическая компания
            </p>
          </div>

          {/* Навигация */}
          <div>
            <p className="text-xs uppercase tracking-widest text-[var(--color-muted)] mb-5">
              Навигация
            </p>
            <ul className="flex flex-col gap-3">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  {/* Обычный <a> — якорный клик перехватывает Lenis (плавный скролл).
                      Пока на главной жива стори, полки about/competencies/partners
                      не имеют DOM id — клик уходит в контроллер (handleStoryNavClick). */}
                  <a
                    href={navHref(item.href)}
                    onClick={(e) => {
                      handleStoryNavClick(e, item.href)
                      clientNav(e)
                    }}
                    className="text-sm text-[var(--color-muted)] hover:text-[var(--color-lime-ink)] transition-colors duration-200"
                    style={{ fontFamily: 'var(--font-body)' }}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Контакты */}
          <div>
            <p className="text-xs uppercase tracking-widest text-[var(--color-muted)] mb-5">
              Контакты
            </p>
            <div
              className="flex flex-col gap-3 text-sm text-[var(--color-muted)]"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              {[CONTACT_INFO.phone, CONTACT_INFO.phoneSecondary].filter((p): p is string => Boolean(p)).map((phone) => (
                <a
                  key={phone}
                  href={`tel:+${phone.replace(/\D/g, '')}`}
                  className="hover:text-[var(--color-lime-ink)] transition-colors duration-200"
                >
                  {phone}
                </a>
              ))}
              <a
                href={`mailto:${CONTACT_INFO.email}`}
                className="hover:text-[var(--color-lime-ink)] transition-colors duration-200"
              >
                {CONTACT_INFO.email}
              </a>
              <span>{CONTACT_INFO.address}</span>
            </div>
          </div>
        </div>

        {/* Копирайт + правовая информация */}
        <div className="mt-10 flex flex-col gap-4 border-t border-[var(--color-line)] pt-6 text-xs text-[var(--color-muted)] sm:flex-row sm:items-center sm:justify-between">
          <span suppressHydrationWarning>© {new Date().getFullYear()} Шумская и партнёры. Все права защищены.</span>
          <nav aria-label="Правовая информация" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {LEGAL_LINKS.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="hover:text-[var(--color-lime-ink)] transition-colors duration-200"
              >
                {label}
              </Link>
            ))}
            {/* «Настройки файлов cookie» — обязательна по политике cookie (п. 6.4) */}
            <CookieSettingsButton className="cursor-pointer hover:text-[var(--color-lime-ink)] transition-colors duration-200" />
          </nav>
          <span>Юридическая компания</span>
        </div>
      </div>
    </footer>
  )
}
