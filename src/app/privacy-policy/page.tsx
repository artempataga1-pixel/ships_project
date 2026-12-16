import type { Metadata } from 'next'
import { LegalDocPage } from '@/components/legal/LegalDocPage'
import { PRIVACY_POLICY_DOC } from '@/constants/content/legal-docs'
import { SITE_URL } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Политика конфиденциальности — Шумская и партнёры',
  description:
    'Цели, порядок и условия обработки персональных данных на сайте shumskaya.pro, меры по их защите и права субъектов персональных данных.',
  alternates: { canonical: `${SITE_URL}/privacy-policy` },
}

export default function PrivacyPolicyPage() {
  return <LegalDocPage doc={PRIVACY_POLICY_DOC} />
}
