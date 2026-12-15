'use client'

import { useSearchParams } from 'next/navigation'
import { CasesLibrary } from '@/components/cases/CasesLibrary'

type Props = Omit<React.ComponentProps<typeof CasesLibrary>, 'initialPractice'>

/* Фильтр из ?practice= читается в браузере: сайт отдаётся готовыми HTML-файлами
   (статическая сборка для хостинга Reg.ru), серверного рендера на каждый
   запрос там нет. До чтения адреса страница показывает все дела. */
export function CasesLibraryFromQuery(props: Props) {
  const requested = useSearchParams().get('practice')
  const initialPractice = props.practices.find((p) => p.slug === requested)?.id
  return <CasesLibrary {...props} initialPractice={initialPractice} />
}
