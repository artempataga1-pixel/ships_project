"""Собирает src/constants/content/legal-docs.ts из четырёх .docx заказчика.

   python3 -I scripts/legal-docs/gen_ts.py src/constants/content/legal-docs.ts

   Файлы берутся из ~/Downloads под теми же именами (см. DOCS)."""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from docx2blocks import parse  # noqa: E402

DOWNLOADS = os.path.expanduser('~/Downloads/')
OUT = sys.argv[1]

DOCS = [
    ('PRIVACY_POLICY_DOC', 'privacy-policy', 'Политика конфиденциальности', 'Политика конфиденциальности.docx'),
    ('COOKIE_POLICY_DOC', 'cookie-policy', 'Политика в отношении обработки файлов cookie', 'Политика cookie.docx'),
    ('PERSONAL_DATA_CONSENT_DOC', 'personal-data-consent', 'Согласие на обработку персональных данных',
     'Согласие_на_обработку_персональных_данных.docx'),
    ('MARKETING_CONSENT_DOC', 'marketing-consent', 'Согласие на получение информационной и рекламной рассылки',
     'Согласие_на_получение_информационной_и_рекламной_рассылки.docx'),
]

out = [
    '/* Юридические документы сайта — дословно из файлов заказчика (.docx от',
    '   16.12.2026, утверждены ИП Шумской А. С.). Файл СГЕНЕРИРОВАН из .docx',
    '   скриптом: нумерация пунктов («1.», «1.1.») восстановлена из списков Word —',
    '   на неё ссылаются сами документы («пункт 8.2», «пункт 5.1»). Текст правится',
    '   в исходных документах, а не здесь. */',
    '',
    "import type { LegalDoc } from '@/types/content'",
    '',
]
for const, slug, title, fname in DOCS:
    blocks = parse(DOWNLOADS + fname)
    # Шапка: «УТВЕРЖДЕНО», кем и когда, название заглавными, таблица редакций
    assert blocks[0]['t'] == 'p' and blocks[0]['text'].startswith('УТВЕРЖДЕНО'), fname
    approved = [blocks[0]['text'], ' '.join(blocks[1]['text'].split())]
    assert blocks[3]['t'] == 'table', fname
    revision = [[' '.join(c.split()) for c in row] for row in blocks[3]['rows']]
    body = blocks[4:]
    doc = {'slug': slug, 'title': title, 'approved': approved, 'revision': revision, 'blocks': body}
    out.append(f'export const {const}: LegalDoc = ' + json.dumps(doc, ensure_ascii=False, indent=2) + '\n')

with open(OUT, 'w', encoding='utf-8') as fh:
    fh.write('\n'.join(out))
print('written', OUT)
