'use client'

import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowRight,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  UserRound,
} from 'lucide-react'

import { MEDIA_MENTIONS, PRACTICE_OPTIONS } from '@/constants/content/contacts'
import { PRODUCTS } from '@/constants/content/products'
import { getPracticeBySlug } from '@/lib/content'
import { readLeadSource } from '@/lib/lead-source'
import './contacts-section.css'
import { contactsContent } from './contacts-content'
import {
  MARKETING_CONSENT_FILE,
  PERSONAL_DATA_CONSENT_FILE,
  PRIVACY_POLICY_FILE,
  legalPageLinkProps,
} from '@/constants/content/legal-files'

/* Логотипы блока «Профессиональное признание и публикации» — состав и порядок
   «по значимости» из аудита заказчика 05.11.2026. Рисуются mask-image: чёрный
   силуэт с лаймовым свечением (раньше были бледно-лаймовыми, «их не видно»). */
const TRUST_ORDER = ['ПРАВО-300', 'Коммерсантъ', 'Российская газета', 'Best Lawyers', 'BusinessFM', 'Деловой квартал']
const trustLogos = TRUST_ORDER.map((name) => MEDIA_MENTIONS.find((m) => m.name === name)).filter(
  (m): m is NonNullable<typeof m> & { logo: string } => Boolean(m?.logo),
)

// Плейсхолдер поля «Как удобнее связаться» — на узких экранах полный текст
// не влезает, поэтому мобилка получает укороченный вариант. Так же на
// ноутбуках до 1600px: поле там узкое (вёрстка в cqw), а шрифт — с нижним
// пределом.
const MOBILE_MEDIA = '(max-width: 560px), (min-width: 901px) and (max-width: 1599px)'

const detailIcons = {
  phone: Phone,
  email: Mail,
  address: MapPin,
} satisfies Record<string, typeof Phone>

/* Маска телефона: цифры нормализуются в +7, остальное отбрасывается.
   Привычная запись через восьмёрку (89131234567, «8 (913) …» из автозаполнения)
   приходит к полю как «7» + «8913…» — восьмёрку считаем кодом страны, иначе
   последняя цифра номера терялась бы. Двенадцатая цифра после «+7 8…» —
   признак записи через восьмёрку; номер на 8xx (Петербург 812 и т. п.)
   набирается 11 цифрами и остаётся как есть. Полностью набранный номер
   не на 8 лишние цифры не портят — они игнорируются. */
const formatPhone = (v: string, prev = ''): string => {
  let d = v.replace(/\D/g, '')
  const prevDigits = prev.replace(/\D/g, '')
  if (prevDigits.length === 11 && !prevDigits.startsWith('78') && d.length > 11) return prev
  if (d.length === 12 && d.startsWith('78')) d = '7' + d.slice(2)
  else if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1)
  d = d.slice(0, 11)
  if (!d) return '+7'
  const n = d.startsWith('7') ? d : '7' + d
  let r = '+7'
  if (n.length > 1) r += ' (' + n.slice(1, 4)
  if (n.length > 4) r += ') ' + n.slice(4, 7)
  if (n.length > 7) r += '-' + n.slice(7, 9)
  if (n.length > 9) r += '-' + n.slice(9, 11)
  return r
}

type FieldErrors = {
  name?: boolean
  phone?: boolean
  message?: boolean
  consent?: boolean
}

export interface ContactsSectionProps {
  /* Предзаполнение с сервера — используется отдельной страницей /contacts,
     которая резолвит ?practice=/?product= в рендере (src/app/contacts/page.tsx).
     Когда пропсы переданы, клиентское чтение URL отключается: значение уже
     пришло в первом HTML, мигания пустой формы нет. На главной пропсов нет —
     там работает прежняя ветка с эффектом. */
  initialPractice?: string
  initialMessage?: string
  /* Отдельная страница /contacts: заголовок блока — главный заголовок страницы
     (h1), на главной — h2 (аудит 05.11.2026) */
  standalone?: boolean
}

/* Подсказка об ошибке рядом с полем: связана с полем через aria-describedby,
   чтобы программа чтения экрана озвучила её вместе с полем */
function FieldError({ id, show, text }: { id: string; show?: boolean; text: string }) {
  if (!show) return null
  return (
    <span className="pb-contact__field-error" id={id}>
      {text}
    </span>
  )
}

/* Секция «Контакты» — блок из contact-section-package, перенесённый в React.
   Фон (люди, интерьер, стеклянная панель, подиум) — public/contact-assets/
   contact-background-4.webp, заголовки/форма/иконки/панели — кодом. Заявка
   уходит в /api/contact (почта и/или Telegram — по переменным окружения),
   роут глобальный, работает одинаково с главной и с отдельной страницы. */
export function ContactsSection({ initialPractice, initialMessage, standalone }: ContactsSectionProps = {}) {
  const Title = standalone ? 'h1' : 'h2'
  const formRef = useRef<HTMLFormElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const messageRef = useRef<HTMLTextAreaElement>(null)
  const consentRef = useRef<HTMLInputElement>(null)

  const [phone, setPhone] = useState('+7')
  const [practice, setPractice] = useState(initialPractice ?? '')
  const [consent, setConsent] = useState(false)
  // Согласие на рассылку — отдельное и необязательное (ст. 18 ФЗ «О рекламе»):
  // без него заявка уходит как обычно
  const [marketingConsent, setMarketingConsent] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle')
  const [statusMessage, setStatusMessage] = useState('')
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_MEDIA)
    const apply = () => setIsMobile(mq.matches)
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])

  /* Предзаполнение формы из query-параметров: со страницы практики кнопки
     «Обсудить задачу» ведут на /?practice=<slug>&product=<slug>#contacts
     (см. ProductsGrid и CTA страницы практики).

     Читаем location.search напрямую, а не через useSearchParams: хук переводит
     дерево в динамический рендер и требует обёртки <Suspense>, из-за чего вся
     секция «Контакты» выпала бы из статического HTML главной. Параметры нужны
     только после гидрации, поэтому эффекта достаточно. Переходы сюда идут
     полной загрузкой страницы (обычные <a>), так что эффект отработает.

     eslint react-hooks/set-state-in-effect отключён точечно: правило бьёт по
     синхронному setState в теле эффекта, но здесь это ровно тот случай, ради
     которого эффекты и нужны — разовое чтение внешнего источника (URL) при
     монтировании. Каскада ререндеров нет: эффект без зависимостей, отрабатывает
     один раз, и только если в адресе реально есть параметр. */
  useEffect(() => {
    /* Предзаполнение пришло пропсами (страница /contacts) — URL читать незачем. */
    if (initialPractice !== undefined || initialMessage !== undefined) return

    const params = new URLSearchParams(window.location.search)

    const practiceSlug = params.get('practice')
    if (practiceSlug) {
      const title = getPracticeBySlug(practiceSlug)?.title
      /* Значение обязано входить в PRACTICE_OPTIONS — по этому же списку
         валидирует сервер (api/contact/route.ts), иначе заявка уйдёт в 400. */
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (title && PRACTICE_OPTIONS.includes(title)) setPractice(title)
    }

    const productSlug = params.get('product')
    if (productSlug && messageRef.current && !messageRef.current.value) {
      const product = PRODUCTS.find((item) => item.slug === productSlug)
      if (product) messageRef.current.value = `Интересует: ${product.title}`
    }
  }, [initialPractice, initialMessage])

  function clearFieldError(field: keyof FieldErrors) {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: false } : prev))
    if (statusMessage) setStatusMessage('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'sending') return

    const form = event.currentTarget
    const data = new FormData(form)
    const name = String(data.get('name') ?? '').trim()
    const message = String(data.get('message') ?? '').trim()
    const contactWay = String(data.get('contactWay') ?? '').trim()
    const honeypot = String(data.get('hp_note') ?? '')
    const digits = phone.replace(/\D/g, '')

    const nextErrors: FieldErrors = {
      name: !name,
      phone: digits.length !== 11,
      message: !message,
      consent: !consent,
    }
    setErrors(nextErrors)

    if (Object.values(nextErrors).some(Boolean)) {
      setStatus('error')
      setStatusMessage(contactsContent.invalidText)
      if (nextErrors.name) nameRef.current?.focus()
      else if (nextErrors.phone) phoneRef.current?.focus()
      else if (nextErrors.message) messageRef.current?.focus()
      else if (nextErrors.consent) consentRef.current?.focus()
      return
    }

    setStatus('sending')
    setStatusMessage('')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        signal: AbortSignal.timeout(35_000),
        headers: { 'Content-Type': 'application/json' },
        // page — откуда пришла заявка (страница практики, кейса, услуги):
        // сотруднику не нужно переспрашивать, что смотрел посетитель.
        // practice — не выбор клиента (поле убрано), а контекст: заявка ушла
        // со страницы этой практики. source — откуда посетитель пришёл на сайт
        // (метки utm_*, внешний referrer), см. LeadSourceTracker.
        body: JSON.stringify({
          name,
          phone: digits,
          contactWay,
          practice,
          message,
          consent: true,
          marketingConsent,
          hp_note: honeypot,
          page: window.location.pathname + window.location.search,
          source: readLeadSource(),
        }),
      })
      if (!res.ok) {
        /* Слишком много попыток подряд — «попробуйте ещё раз» тут не поможет */
        setStatus('error')
        setStatusMessage(res.status === 429 ? contactsContent.rateLimitedText : contactsContent.errorText)
        return
      }

      form.reset()
      /* form.reset() возвращает textarea к defaultValue, а на /contacts там
         лежит подставленный продукт («Интересует: …») — после успешной
         отправки он всплыл бы обратно в пустой на вид форме. Чистим явно. */
      if (messageRef.current) messageRef.current.value = ''
      setPhone('+7')
      setConsent(false)
      setMarketingConsent(false)
      setErrors({})
      setStatus('success')
      setStatusMessage(contactsContent.successText)
    } catch {
      setStatus('error')
      setStatusMessage(contactsContent.errorText)
    }
  }

  return (
    <section className="pb-contact" id="contacts" aria-labelledby="pb-contact-title">
      <div className="pb-contact__stage">
        {/* Отдельный id для якорной посадки: у секции сверху фото-баннер
            (мобильный pb-contact__stage padding-top), и переход по «/#contacts»
            должен долистывать ДО заголовка, а не до фото. См. HomeAnchorScroll. */}
        <header className="pb-contact__intro scroll-mt-16" id="contacts-anchor">
          <p className="pb-contact__eyebrow">{contactsContent.eyebrow}</p>
          <Title className="pb-contact__title" id="pb-contact-title">
            {contactsContent.titleLine1}
            <br />
            {contactsContent.titleLine2}
          </Title>
          <p className="pb-contact__lead">
            {contactsContent.subtitleLine1}
            <br />
            {contactsContent.subtitleLine2}
          </p>
        </header>

        <form ref={formRef} className="pb-contact__form" onSubmit={handleSubmit} noValidate>
          <div className="pb-contact__field">
            <UserRound aria-hidden="true" />
            <label className="pb-contact__sr-only" htmlFor="pb-name">
              Ваше имя
            </label>
            <input
              ref={nameRef}
              id="pb-name"
              name="name"
              type="text"
              maxLength={200}
              autoComplete="name"
              placeholder="Ваше имя"
              required
              aria-invalid={errors.name ? 'true' : undefined}
              aria-describedby={errors.name ? 'pb-name-error' : undefined}
              onChange={() => clearFieldError('name')}
            />
            <FieldError id="pb-name-error" show={errors.name} text={contactsContent.fieldErrors.name} />
          </div>

          <div className="pb-contact__field">
            <Phone aria-hidden="true" />
            <label className="pb-contact__sr-only" htmlFor="pb-phone">
              Телефон
            </label>
            <input
              ref={phoneRef}
              id="pb-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="Телефон"
              required
              value={phone}
              aria-invalid={errors.phone ? 'true' : undefined}
              aria-describedby={errors.phone ? 'pb-phone-error' : undefined}
              onChange={(e) => {
                setPhone(formatPhone(e.target.value, phone))
                clearFieldError('phone')
              }}
            />
            <FieldError id="pb-phone-error" show={errors.phone} text={contactsContent.fieldErrors.phone} />
          </div>

          {/* Вместо выбора практики (убран по ответу заказчика 01.12.2026) —
              свободное поле: клиент сам пишет, как и когда ему удобнее */}
          <div className="pb-contact__field">
            <MessageCircle aria-hidden="true" />
            <label className="pb-contact__sr-only" htmlFor="pb-contact-way">
              {contactsContent.contactWayLabel}
            </label>
            <input
              id="pb-contact-way"
              name="contactWay"
              type="text"
              maxLength={200}
              autoComplete="off"
              placeholder={isMobile ? contactsContent.contactWayPlaceholderShort : contactsContent.contactWayPlaceholder}
            />
          </div>

          <div className="pb-contact__field pb-contact__field--message">
            <MessageSquare aria-hidden="true" />
            <label className="pb-contact__sr-only" htmlFor="pb-message">
              Кратко опишите вопрос
            </label>
            <textarea
              ref={messageRef}
              id="pb-message"
              name="message"
              rows={4}
              maxLength={2000}
              placeholder={contactsContent.messagePlaceholder}
              defaultValue={initialMessage}
              required
              aria-invalid={errors.message ? 'true' : undefined}
              aria-describedby={errors.message ? 'pb-message-error' : undefined}
              onChange={() => clearFieldError('message')}
            />
            <FieldError id="pb-message-error" show={errors.message} text={contactsContent.fieldErrors.message} />
          </div>

          {/* Антиспам-поле: посетитель его не видит. */}
          <label className="pb-contact__honey" aria-hidden="true">
            Не заполняйте это поле
            <input name="hp_note" type="text" tabIndex={-1} autoComplete="new-password" />
          </label>

          <button className="pb-contact__submit" type="submit" disabled={status === 'sending'}>
            <span>{status === 'sending' ? 'ОТПРАВКА…' : contactsContent.submitLabel}</span>
            <ArrowRight aria-hidden="true" />
          </button>

          <label className="pb-contact__consent">
            <input
              ref={consentRef}
              type="checkbox"
              name="consent"
              checked={consent}
              aria-invalid={errors.consent ? 'true' : undefined}
              aria-describedby={errors.consent ? 'pb-consent-error' : undefined}
              onChange={(e) => {
                setConsent(e.target.checked)
                clearFieldError('consent')
              }}
            />
            <span>
              Даю{' '}
              <a {...legalPageLinkProps(PERSONAL_DATA_CONSENT_FILE)}>
                согласие на обработку персональных данных
              </a>{' '}
              и подтверждаю, что ознакомлен(а) с{' '}
              <a {...legalPageLinkProps(PRIVACY_POLICY_FILE)}>
                Политикой конфиденциальности
              </a>
              {errors.consent && (
                <span className="pb-contact__consent-error" id="pb-consent-error">
                  {contactsContent.fieldErrors.consent}
                </span>
              )}
            </span>
          </label>

          <label className="pb-contact__consent">
            <input
              type="checkbox"
              name="marketingConsent"
              checked={marketingConsent}
              onChange={(e) => setMarketingConsent(e.target.checked)}
            />
            <span>
              Согласен(на) получать{' '}
              <a {...legalPageLinkProps(MARKETING_CONSENT_FILE)}>
                информационную и рекламную рассылку
              </a>{' '}
              (необязательно)
            </span>
          </label>

          <p className="pb-contact__status" role="status" aria-live="polite" data-state={status === 'error' ? 'error' : undefined}>
            {statusMessage}
          </p>
        </form>

        <address className="pb-contact__details" aria-label="Контактная информация">
          {contactsContent.details.map((item) => {
            const Icon = detailIcons[item.type]
            return (
              <div className="pb-contact__detail" key={item.type}>
                <span className="pb-contact__detail-icon">
                  <Icon aria-hidden="true" />
                </span>
                <span>
                  {item.links?.map((link) => (
                    <a key={link.href} href={link.href}>
                      {link.label}
                    </a>
                  ))}
                  {item.title && <strong>{item.title}</strong>}
                  {item.text && <small>{item.text}</small>}
                  {item.extraLink && (
                    <a
                      className="pb-contact__map-link"
                      href={item.extraLink.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {item.extraLink.label} ↗<span className="pb-contact__sr-only">, откроется в новой вкладке</span>
                    </a>
                  )}
                </span>
              </div>
            )
          })}
        </address>

        <section className="pb-contact__trust" aria-labelledby="pb-trust-title">
          <h3 id="pb-trust-title">Профессиональное признание и публикации</h3>
          <div className="pb-contact__trust-logos" aria-label="Рейтинги и издания">
            {/* Свечение — на обёртке: filter самого элемента с маской
                срезался бы той же маской */}
            {trustLogos.map((item) => (
              <span
                key={item.name}
                className={`pb-contact__trust-item${
                  item.logoWidth && item.logoHeight && item.logoWidth / item.logoHeight >= 8 ? ' pb-contact__trust-item--wide' : ''
                }`}
              >
                <span
                  className="pb-contact__trust-logo"
                  style={{ WebkitMaskImage: `url(${item.logo})`, maskImage: `url(${item.logo})` }}
                  role="img"
                  aria-label={item.name}
                />
              </span>
            ))}
          </div>
        </section>
      </div>
    </section>
  )
}
