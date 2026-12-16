import Link from 'next/link'
import { Fragment, type ReactNode } from 'react'
import type { LegalBlock, LegalDoc } from '@/types/content'
import { ScrollTopOnLoad } from '@/components/ui/ScrollTopOnLoad'
import { legalFileBySlug } from '@/constants/content/legal-files'

/* Страница юридического документа заказчика (политики и согласия от
   16.12.2026). Текст — дословно из .docx (legal-docs.ts), здесь только
   оформление: нумерация пунктов как в документе, таблицы с прокруткой на
   телефоне, ссылки на адреса, почту, телефон и соседние документы. Под
   шапкой — «Скачать оригинал»: присланный файл Word без изменений. */

/* Упоминания других документов в тексте становятся ссылками на них.
   Ссылку на текущий документ не ставим. */
const DOC_LINKS: { re: RegExp; href: string }[] = [
  { re: /Политик[а-яё]* в отношении обработки файлов cookie/, href: '/cookie-policy' },
  { re: /Политик[а-яё]* конфиденциальности/, href: '/privacy-policy' },
]
const TOKEN = new RegExp(
  [
    'https?:\\/\\/[^\\s,;)»]+[^\\s,;)».]',
    '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}',
    '\\+7 \\(\\d{3}\\) \\d{3}-\\d{2}-\\d{2}',
    ...DOC_LINKS.map((d) => d.re.source),
  ].join('|'),
  'g',
)

const linkClass =
  'underline decoration-[var(--color-lime-ink)]/40 underline-offset-[3px] hover:text-[var(--color-lime-ink)] transition-colors'

function linkify(text: string, currentHref: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(TOKEN)) {
    const s = m[0]
    const i = m.index ?? 0
    if (i > last) out.push(text.slice(last, i))
    let node: ReactNode = s
    if (/^https?:/.test(s)) {
      // Свой сайт — внутренняя ссылка, чужой — в новой вкладке
      const own = s.match(/^https?:\/\/shumskaya\.pro(\/.*)?$/)
      node = own ? (
        <Link key={i} href={own[1] || '/'} className={linkClass}>
          {s}
        </Link>
      ) : (
        <a key={i} href={s} target="_blank" rel="noopener noreferrer" className={linkClass}>
          {s}
        </a>
      )
    } else if (s.includes('@')) {
      node = (
        <a key={i} href={`mailto:${s}`} className={linkClass}>
          {s}
        </a>
      )
    } else if (s.startsWith('+7')) {
      node = (
        <a key={i} href={`tel:${s.replace(/[^\d+]/g, '')}`} className={linkClass}>
          {s}
        </a>
      )
    } else {
      const doc = DOC_LINKS.find((d) => d.re.test(s))
      if (doc && doc.href !== currentHref) {
        node = (
          <Link key={i} href={doc.href} className={linkClass}>
            {s}
          </Link>
        )
      }
    }
    out.push(node)
    last = i + s.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

const bodyClass = 'text-[0.98rem] leading-relaxed text-[var(--color-text)]/85 md:text-base'

/* Таблица «ключ — значение» (реквизиты оператора, редакции документа) */
function KeyValue({ rows, href }: { rows: string[][]; href: string }) {
  return (
    <dl className="mt-5 grid gap-x-8 gap-y-3 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-white/70 p-6 sm:grid-cols-[minmax(0,16rem)_1fr] md:p-7">
      {rows.map(([k, v]) => (
        <Fragment key={k}>
          <dt className="text-sm text-[var(--color-muted)]">{k}</dt>
          <dd className={`${bodyClass} font-medium`}>{linkify(v ?? '', href)}</dd>
        </Fragment>
      ))}
    </dl>
  )
}

function Table({ rows, href }: { rows: string[][]; href: string }) {
  const [head, ...body] = rows
  const cols = head.length
  return (
    <div className="mt-5 overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-white/70">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm leading-relaxed">
        <thead>
          <tr className="border-b border-[var(--color-line)] bg-[var(--color-surface-soft)]">
            {head.map((c, i) => (
              <th key={i} scope="col" className="px-4 py-3 align-top font-semibold text-[var(--color-text)]">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, r) =>
            row.length < cols ? (
              // Подзаголовок группы (например, «Технические (строго необходимые)»)
              <tr key={r} className="border-b border-[var(--color-line)] bg-[var(--color-surface-soft)]/60">
                <th colSpan={cols} scope="colgroup" className="px-4 py-2.5 font-semibold text-[var(--color-lime-ink)]">
                  {row.join(' ')}
                </th>
              </tr>
            ) : (
              <tr key={r} className="border-b border-[var(--color-line)] last:border-0">
                {row.map((c, i) => (
                  <td key={i} className="px-4 py-3 align-top text-[var(--color-text)]/85">
                    {linkify(c, href)}
                  </td>
                ))}
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  )
}

/* Подряд идущие li — один список */
type Group = { kind: 'block'; block: LegalBlock; inContacts: boolean } | { kind: 'list'; items: string[] }

function group(blocks: LegalBlock[]): Group[] {
  const out: Group[] = []
  let contacts = false
  for (const b of blocks) {
    if (b.t === 'h') contacts = /^Контактная информация/.test(b.text)
    if (b.t === 'li') {
      const prev = out[out.length - 1]
      if (prev?.kind === 'list') prev.items.push(b.text)
      else out.push({ kind: 'list', items: [b.text] })
    } else {
      out.push({ kind: 'block', block: b, inContacts: contacts })
    }
  }
  return out
}

export function LegalDocPage({ doc }: { doc: LegalDoc }) {
  const href = `/${doc.slug}`
  const file = legalFileBySlug(doc.slug)
  return (
    <main
      className="relative min-h-svh overflow-hidden bg-[var(--color-bg)] lg:min-h-dvh"
      style={{
        background:
          'radial-gradient(circle at 74% 30%, rgba(168,204,51,.09), transparent 26%), linear-gradient(180deg,#ffffff 0%,#fafafa 58%,#f7f7f5 100%)',
      }}
    >
      <ScrollTopOnLoad />
      <article className="relative z-10 mx-auto max-w-[1040px] px-6 pb-28 pt-36 md:pt-44">
        <Link
          href="/"
          className="btn-lime-fill inline-flex h-11 items-center justify-center rounded-md px-6 text-sm font-semibold"
        >
          ← На главную
        </Link>

        <p className="mt-10 text-xs uppercase leading-relaxed tracking-[0.12em] text-[var(--color-muted)]">
          {doc.approved.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </p>
        <h1 className="mt-4 font-heading text-[clamp(1.7rem,4vw,2.9rem)] font-black leading-[1.08] tracking-[-0.02em] text-[var(--color-text)]">
          {doc.title}
        </h1>
        <KeyValue rows={doc.revision} href={href} />
        {file && (
          <a
            href={file.href}
            download={file.download}
            type="application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="mt-5 inline-flex h-11 items-center gap-2 rounded-md border border-[var(--color-line)] bg-white px-5 text-sm font-semibold text-[var(--color-text)] transition-colors hover:border-[var(--color-lime-ink)] hover:text-[var(--color-lime-ink)]"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M4 19h16" />
            </svg>
            Скачать оригинал (.docx)
          </a>
        )}

        <div className="mt-6">
          {group(doc.blocks).map((g, gi) => {
            if (g.kind === 'list') {
              return (
                <ul key={gi} className="mt-3 space-y-2 pl-1 md:pl-10">
                  {g.items.map((item) => (
                    <li key={item} className="flex gap-3">
                      <span className="mt-[0.6em] h-[6px] w-[6px] shrink-0 rounded-full bg-[var(--color-lime)]" />
                      <span className={bodyClass}>{linkify(item, href)}</span>
                    </li>
                  ))}
                </ul>
              )
            }
            const b = g.block
            if (b.t === 'h') {
              return (
                <h2
                  key={gi}
                  id={`section-${b.n.replace(/\.$/, '')}`}
                  className="mt-12 scroll-mt-28 font-heading text-[1.35rem] font-extrabold leading-snug text-[var(--color-text)] md:mt-14 md:text-2xl"
                >
                  <span className="text-[var(--color-lime-ink)]">{b.n}</span> {b.text}
                </h2>
              )
            }
            if (b.t === 'table') {
              return g.inContacts ? (
                <KeyValue key={gi} rows={b.rows} href={href} />
              ) : (
                <Table key={gi} rows={b.rows} href={href} />
              )
            }
            if (b.t === 'li') return null // списки собраны в group()
            if (b.n) {
              return (
                <p
                  key={gi}
                  id={`p-${b.n.replace(/\.$/, '')}`}
                  className={`${bodyClass} mt-4 flex scroll-mt-28 gap-3`}
                >
                  <span className="min-w-[2.6rem] shrink-0 font-semibold text-[var(--color-text)]">{b.n}</span>
                  <span>{linkify(b.text, href)}</span>
                </p>
              )
            }
            return (
              <p key={gi} className={`${bodyClass} mt-4`}>
                {linkify(b.text, href)}
              </p>
            )
          })}
        </div>
      </article>
    </main>
  )
}
