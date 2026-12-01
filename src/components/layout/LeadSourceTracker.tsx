'use client'

import { useEffect } from 'react'

import { rememberLeadSource } from '@/lib/lead-source'

/* Запоминает, откуда посетитель пришёл на сайт (utm_*, referrer), чтобы
   передать это с заявкой. Ничего не рисует. См. src/lib/lead-source.ts */
export function LeadSourceTracker() {
  useEffect(() => {
    rememberLeadSource()
  }, [])
  return null
}
