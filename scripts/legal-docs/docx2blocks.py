"""Разбор юридических .docx в блоки для сайта: заголовки разделов «1.»,
пункты «1.1.», маркированные списки, таблицы. Печатает JSON."""
import json
import re
import sys
import zipfile
from xml.etree import ElementTree as ET

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'


def text_of(el):
    parts = []
    for node in el.iter():
        if node.tag == W + 't':
            parts.append(node.text or '')
        elif node.tag == W + 'tab':
            parts.append(' ')
        elif node.tag in (W + 'br', W + 'cr'):
            parts.append('\n')
    s = ''.join(parts)
    s = s.replace(' ', ' ')
    s = re.sub(r'[ \t]+', ' ', s)
    return s.strip()


def parse(path):
    z = zipfile.ZipFile(path)
    numbering = ET.fromstring(z.read('word/numbering.xml'))
    abstract = {}
    for a in numbering.findall(W + 'abstractNum'):
        lv = {}
        for l in a.findall(W + 'lvl'):
            fmt = l.find(W + 'numFmt')
            lv[l.get(W + 'ilvl')] = fmt.get(W + 'val') if fmt is not None else 'bullet'
        abstract[a.get(W + 'abstractNumId')] = lv
    num2abs = {n.get(W + 'numId'): n.find(W + 'abstractNumId').get(W + 'val') for n in numbering.findall(W + 'num')}

    body = ET.fromstring(z.read('word/document.xml')).find(W + 'body')
    blocks = []
    counters = {}  # abstractId -> [lvl0, lvl1, ...]
    for child in body:
        if child.tag == W + 'p':
            t = text_of(child)
            np_ = child.find(f'{W}pPr/{W}numPr')
            if np_ is not None and np_.find(W + 'numId') is not None:
                nid = np_.find(W + 'numId').get(W + 'val')
                il = int(np_.find(W + 'ilvl').get(W + 'val')) if np_.find(W + 'ilvl') is not None else 0
                aid = num2abs.get(nid)
                fmt = abstract.get(aid, {}).get(str(il), 'bullet')
                if fmt == 'decimal':
                    c = counters.setdefault(aid, [0] * 9)
                    c[il] += 1
                    for k in range(il + 1, 9):
                        c[k] = 0
                    n = '.'.join(str(c[k]) for k in range(il + 1)) + '.'
                    if not t:
                        continue
                    blocks.append({'t': 'h' if il == 0 else 'p', 'n': n, 'text': t})
                else:
                    if t:
                        blocks.append({'t': 'li', 'text': t})
            else:
                if t:
                    blocks.append({'t': 'p', 'text': t})
        elif child.tag == W + 'tbl':
            rows = []
            for tr in child.findall(W + 'tr'):
                cells = [text_of(tc) for tc in tr.findall(W + 'tc')]
                rows.append(cells)
            blocks.append({'t': 'table', 'rows': rows})
    return blocks


if __name__ == '__main__':
    print(json.dumps(parse(sys.argv[1]), ensure_ascii=False, indent=1))
