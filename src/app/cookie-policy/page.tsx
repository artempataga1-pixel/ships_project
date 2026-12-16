import type { Metadata } from 'next'
import { LegalDocPage } from '@/components/legal/LegalDocPage'
import { COOKIE_POLICY_DOC } from '@/constants/content/legal-docs'
import { SITE_URL } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Политика в отношении обработки файлов cookie — Шумская и партнёры',
  description:
    'Какие файлы cookie используются на сайте shumskaya.pro, для чего, как долго хранятся и как отозвать согласие на их обработку.',
  alternates: { canonical: `${SITE_URL}/cookie-policy` },
}

export default function CookiePolicyPage() {
  return <LegalDocPage doc={COOKIE_POLICY_DOC} />
}
