import { NextRequest, NextResponse } from 'next/server'
import nodemailer from 'nodemailer'
import { PRACTICE_OPTIONS } from '@/constants/content/contacts'

/* ── КУДА УХОДЯТ ЗАЯВКИ ──────────────────────────────────────────────────

   Два независимых канала, каждый включается своими переменными окружения
   (Vercel → Settings → Environment Variables):

   • Почта (SMTP) — SMTP_HOST, SMTP_PORT (465 по умолчанию), SMTP_USER,
     SMTP_PASS, LEAD_EMAIL_TO (через запятую), LEAD_EMAIL_FROM (по умолчанию
     SMTP_USER). Для ящика на Яндекс 360: smtp.yandex.ru, 465, пароль
     приложения.
   • Telegram — TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_IDS.

   Заказчик 01.12.2026: по словам Максима, пересылка заявок в Telegram
   создаёт риск санкций по российскому законодательству; просили хотя бы
   почту, дальше — бот в MAX и, если получится, CRM «Джеффит». Чтобы
   отключить Telegram, достаточно удалить его переменные — код трогать не
   нужно. Нужен хотя бы один канал, иначе заявка не принимается (500). */

/* Экранирование для Telegram HTML parse_mode: достаточно &, <, >
   (порядок важен — сначала &). */
function escapeHtml(s: string): string {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

/* Русские слаги и параметры в адресе приходят закодированными — для
   сотрудника раскодируем, а битую последовательность оставляем как есть */
function decodeURIComponentSafe(s: string): string {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

function formatMoscowTime(): string {
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date())
}

/* Номер заявки из московской даты: #ДДММ-ЧЧММ (например #1607-2143).
   Счётчика в serverless нет, поэтому номер — из момента поступления. */
function leadNumber(): string {
  const parts = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date())
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00'
  return `#${get('day')}${get('month')}-${get('hour')}${get('minute')}`
}

/* Rate-limit по IP: best-effort — Map живёт в памяти warm-инстанса serverless-функции,
   при холодном старте или параллельном инстансе счётчик чистый. От двойных кликов
   и примитивных ботов защищает, от целевого спама — нет (тогда Turnstile/Redis). */
const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_MAX = 5
const hits = new Map<string, number[]>()

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  if (hits.size > 500) {
    for (const [key, times] of hits) {
      if (times.every((t) => now - t > RATE_WINDOW_MS)) hits.delete(key)
    }
  }
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS)
  if (recent.length >= RATE_MAX) return true
  recent.push(now)
  hits.set(ip, recent)
  return false
}

async function sendTelegram(token: string, chatId: string, text: string): Promise<boolean> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
        signal: AbortSignal.timeout(7_000),
      })
      if (res.ok) return true
      console.error(`[contact] Telegram ответил ошибкой (chat ${chatId}, попытка ${attempt}):`, await res.text())
    } catch (err) {
      console.error(`[contact] сбой запроса к Telegram (chat ${chatId}, попытка ${attempt}):`, err)
    }
    if (attempt === 1) await new Promise((r) => setTimeout(r, 700))
  }
  return false
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'bad_request' }, { status: 400 })
  }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const phone = typeof body.phone === 'string' ? body.phone.replace(/\D/g, '') : ''
  const email = typeof body.email === 'string' ? body.email.trim() : ''
  const practice = typeof body.practice === 'string' ? body.practice.trim() : ''
  /* Как клиенту удобнее связаться — свободный текст вместо выбора практики */
  const contactWay = typeof body.contactWay === 'string' ? body.contactWay.trim() : ''
  const source = parseSource(body.source)
  const message = typeof body.message === 'string' ? body.message.trim() : ''
  const honeypot = typeof body.website === 'string' ? body.website.trim() : ''
  /* Страница, с которой ушла заявка: только путь сайта, не длиннее 300 знаков —
     иначе не показываем */
  const pageRaw = typeof body.page === 'string' ? body.page.trim() : ''
  const page = pageRaw.startsWith('/') && !pageRaw.startsWith('//') && pageRaw.length <= 300 ? pageRaw : ''

  /* Honeypot: людям поле не видно; заполнено — значит бот. Отвечаем фейковым
     успехом, чтобы не подсказывать спамеру, что его вычислили. */
  if (honeypot) {
    console.warn('[contact] honeypot сработал, заявка отброшена')
    return NextResponse.json({ ok: true })
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  if (isRateLimited(ip)) {
    return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 })
  }

  const valid =
    name.length > 0 &&
    name.length <= 200 &&
    phone.length === 11 &&
    (phone[0] === '7' || phone[0] === '8') &&
    message.length <= 2000 &&
    email.length <= 200 &&
    contactWay.length <= 200 &&
    (practice === '' || PRACTICE_OPTIONS.includes(practice))
  if (!valid) {
    return NextResponse.json({ ok: false, error: 'validation' }, { status: 400 })
  }

  const token = process.env.TELEGRAM_BOT_TOKEN
  const chatIdsRaw = process.env.TELEGRAM_CHAT_IDS
  const telegramOn = Boolean(token && chatIdsRaw)
  const mail = mailConfig()
  if (!telegramOn && !mail) {
    console.error('[contact] не настроен ни один канал: нет SMTP_* / LEAD_EMAIL_TO и нет TELEGRAM_*')
    return NextResponse.json({ ok: false, error: 'config' }, { status: 500 })
  }

  /* Резервная копия заявки в логах (Vercel → Logs) — пишем ДО отправки,
     чтобы данные не потерялись, даже если каналы недоступны. */
  console.log(
    '[contact] заявка:',
    JSON.stringify({ name, phone, email, contactWay, practice, message, page, source, ts: new Date().toISOString() }),
  )

  const lead: Lead = {
    number: leadNumber(),
    name,
    // +7 (913) 769-73-37 — читаемо в письме и в чате
    phone: `+7 (${phone.slice(1, 4)}) ${phone.slice(4, 7)}-${phone.slice(7, 9)}-${phone.slice(9, 11)}`,
    email,
    contactWay,
    practice,
    message,
    page: page ? decodeURIComponentSafe(page) : '',
    source: formatSource(source),
    time: `${formatMoscowTime()} (МСК)`,
  }

  const jobs: Promise<boolean>[] = []
  if (mail) jobs.push(sendMail(mail, lead))
  if (telegramOn) {
    const text = telegramText(lead)
    const chatIds = chatIdsRaw!.split(',').map((s) => s.trim()).filter(Boolean)
    jobs.push(
      Promise.allSettled(chatIds.map((id) => sendTelegram(token!, id, text))).then((r) =>
        r.some((x) => x.status === 'fulfilled' && x.value),
      ),
    )
  }
  const results = await Promise.allSettled(jobs)
  const delivered = results.some((r) => r.status === 'fulfilled' && r.value)

  if (!delivered) {
    return NextResponse.json({ ok: false, error: 'delivery' }, { status: 502 })
  }
  return NextResponse.json({ ok: true })
}

/* ── Заявка в одном виде для всех каналов ── */

interface Lead {
  number: string
  name: string
  phone: string
  email: string
  contactWay: string
  practice: string
  message: string
  page: string
  source: string
  time: string
}

/* Поля заявки по порядку: подпись и значение («—», если пусто) */
function leadRows(lead: Lead): [string, string][] {
  return [
    ['Имя', lead.name],
    ['Телефон', lead.phone],
    ['Как удобнее связаться', lead.contactWay || '—'],
    ...(lead.email ? ([['E-mail', lead.email]] as [string, string][]) : []),
    ['Сообщение', lead.message || '—'],
    ['Практика (по странице)', lead.practice || '—'],
    ['Страница', lead.page || '—'],
    ['Источник', lead.source || 'прямой заход'],
  ]
}

function telegramText(lead: Lead): string {
  return [
    `🔔 <b>Новая заявка ${lead.number}</b>`,
    '',
    ...leadRows(lead).map(([k, v]) => `<b>${k}:</b> ${escapeHtml(v)}`),
    '',
    `<i>${lead.time}</i>`,
  ].join('\n')
}

/* ── Почта ── */

interface MailConfig {
  host: string
  port: number
  user: string
  pass: string
  from: string
  to: string[]
}

function mailConfig(): MailConfig | null {
  const host = process.env.SMTP_HOST
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS
  const to = (process.env.LEAD_EMAIL_TO ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  if (!host || !user || !pass || to.length === 0) return null
  const port = Number(process.env.SMTP_PORT) || 465
  return { host, port, user, pass, from: process.env.LEAD_EMAIL_FROM || user, to }
}

async function sendMail(cfg: MailConfig, lead: Lead): Promise<boolean> {
  const rows = leadRows(lead)
  try {
    const transport = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      auth: { user: cfg.user, pass: cfg.pass },
      connectionTimeout: 8_000,
      greetingTimeout: 8_000,
      socketTimeout: 10_000,
    })
    await transport.sendMail({
      from: { name: 'Сайт «Шумская и партнёры»', address: cfg.from },
      to: cfg.to,
      subject: `Заявка с сайта ${lead.number}: ${lead.name}`,
      text: [`Новая заявка ${lead.number}`, '', ...rows.map(([k, v]) => `${k}: ${v}`), '', lead.time].join('\n'),
      html:
        `<h2 style="font-family:Arial,sans-serif">Новая заявка ${escapeHtml(lead.number)}</h2>` +
        '<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">' +
        rows
          .map(
            ([k, v]) =>
              `<tr><td style="color:#666;vertical-align:top;white-space:nowrap">${k}</td>` +
              `<td style="white-space:pre-wrap">${escapeHtml(v)}</td></tr>`,
          )
          .join('') +
        `</table><p style="font-family:Arial,sans-serif;color:#888;font-size:12px">${lead.time}</p>`,
    })
    return true
  } catch (err) {
    console.error('[contact] сбой отправки письма:', err)
    return false
  }
}

/* ── Источник перехода (utm_*, referrer) — приходит из sessionStorage
   посетителя (src/lib/lead-source.ts), поэтому проверяем всё ── */

interface Source {
  utm: Record<string, string>
  referrer: string
  landing: string
}

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']
const clip = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 300) : '')

function parseSource(raw: unknown): Source | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const utm: Record<string, string> = {}
  if (r.utm && typeof r.utm === 'object') {
    for (const key of UTM_KEYS) {
      const v = clip((r.utm as Record<string, unknown>)[key])
      if (v) utm[key] = v
    }
  }
  const landing = clip(r.landing)
  return {
    utm,
    referrer: clip(r.referrer),
    landing: landing.startsWith('/') && !landing.startsWith('//') ? landing : '',
  }
}

function formatSource(s: Source | null): string {
  if (!s) return ''
  const parts: string[] = []
  const utm = Object.entries(s.utm).map(([k, v]) => `${k}=${v}`)
  if (utm.length) parts.push(utm.join(', '))
  if (s.referrer) parts.push(`переход с ${s.referrer}`)
  if (parts.length && s.landing) parts.push(`вход на ${decodeURIComponentSafe(s.landing)}`)
  return parts.join('; ')
}
