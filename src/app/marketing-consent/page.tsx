import type { Metadata } from 'next'
import { LegalDocPage } from '@/components/legal/LegalDocPage'
import { MARKETING_CONSENT_DOC } from '@/constants/content/legal-docs'
import { SITE_URL } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Согласие на получение информационной и рекламной рассылки — Шумская и партнёры',
  description:
    'Текст согласия на получение информационных и рекламных сообщений по электронной почте и в мессенджере MAX.',
  alternates: { canonical: `${SITE_URL}/marketing-consent` },
}

export default function MarketingConsentPage() {
  return <LegalDocPage doc={MARKETING_CONSENT_DOC} />
}
