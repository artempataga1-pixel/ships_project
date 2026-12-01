/* Источник перехода для заявки: рекламные метки utm_* и внешний referrer.

   Метки есть только в адресе ПЕРВОЙ страницы визита: посетитель пришёл по
   рекламе на главную, походил по кейсам и оставил заявку уже с /contacts —
   там меток в адресе нет. Поэтому запоминаем их при входе на сайт
   (LeadSourceTracker в layout) в sessionStorage и читаем при отправке формы.
   Первый источник визита не перезаписывается внутренними переходами.

   Заказчик 01.12.2026 согласился со структурой заявки, где есть «источник
   перехода и рекламные метки при наличии». */

const STORAGE_KEY = 'shp-lead-source'
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const
const MAX_LEN = 300

export interface LeadSource {
  utm?: Partial<Record<(typeof UTM_KEYS)[number], string>>
  /* Внешний сайт, с которого пришли (поисковик, соцсеть); свой домен не пишем */
  referrer?: string
  /* Страница входа на сайт */
  landing?: string
}

/* Вызывается один раз при загрузке любой страницы. Если в этой вкладке
   источник уже сохранён — ничего не трогаем. */
export function rememberLeadSource(): void {
  try {
    if (sessionStorage.getItem(STORAGE_KEY)) return
    const params = new URLSearchParams(window.location.search)
    const utm: LeadSource['utm'] = {}
    for (const key of UTM_KEYS) {
      const value = params.get(key)?.trim()
      if (value) utm[key] = value.slice(0, MAX_LEN)
    }
    let referrer: string | undefined
    if (document.referrer) {
      const ref = new URL(document.referrer)
      if (ref.host !== window.location.host) referrer = (ref.host + ref.pathname).slice(0, MAX_LEN)
    }
    const source: LeadSource = {
      ...(Object.keys(utm).length ? { utm } : {}),
      ...(referrer ? { referrer } : {}),
      landing: window.location.pathname.slice(0, MAX_LEN),
    }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(source))
  } catch {
    // приватный режим / запрет хранилища — заявка уйдёт без источника
  }
}

export function readLeadSource(): LeadSource | undefined {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as LeadSource) : undefined
  } catch {
    return undefined
  }
}
