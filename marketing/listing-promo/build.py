import json, sys, io, os
import qrcode, qrcode.image.svg
d = json.load(open(sys.argv[1], encoding='utf8'))
qr = qrcode.make(d['url'], image_factory=qrcode.image.svg.SvgPathImage, box_size=10, border=0)
buf = io.BytesIO(); qr.save(buf); svg = buf.getvalue().decode()
svg = svg[svg.index('<svg'):]
rupees = d['pricePaise'] // 100
def inr(n):
    s = str(n); head, tail = s[:-3], s[-3:]
    parts = []
    while len(head) > 2: parts.insert(0, head[-2:]); head = head[:-2]
    if head: parts.insert(0, head)
    return ','.join(parts + [tail]) if parts else tail
row3 = d.get('row3', {})
m = {
 'CITY_EN': d['city']['en'], 'CITY_TA': d['city']['ta'], 'CITYIN_EN': d['cityIn']['en'], 'CITYIN_TA': d['cityIn']['ta'],
 'YEAR': d['year'], 'MAKE_EN': d['make']['en'], 'MAKE_TA': d['make']['ta'], 'MODEL_EN': d['model']['en'], 'MODEL_TA': d['model']['ta'],
 'FUEL_EN': d['fuel']['en'], 'FUEL_TA': d['fuel']['ta'], 'TRANS_EN': d['transmission']['en'], 'TRANS_TA': d['transmission']['ta'],
 'BODY_EN': d['body']['en'], 'BODY_TA': d['body']['ta'], 'KM_EN': d['km']['en'], 'KM_TA': d['km']['ta'],
 'OWNER_BIG': d['owner']['big'], 'OWNER_EN': d['owner']['en'], 'OWNER_TA': d['owner']['ta'],
 'REG': d['registration'], 'COLOUR_EN': d['colour']['en'], 'COLOUR_TA': d['colour']['ta'],
 'PRICE': inr(rupees), 'PRICE_RUPEES': str(rupees),
 'DEALER_EN': d['dealer']['en'], 'DEALER_TA': d['dealer']['ta'], 'REGION_EN': d['region']['en'], 'REGION_TA': d['region']['ta'],
 'IMG_HERO': d['images']['hero'], 'IMG_SIDE': d['images']['side'], 'IMG_INT_WIDE': d['images']['interiorWide'],
 'IMG_INT_SEAT': d['images']['interiorSeat'], 'IMG_ODO': d['images']['odometer'], 'IMG_SIDE2': d['images']['side2'], 'IMG_FRONT': d['images']['front'],
 'QR': svg,
 'ROW3_L_EN': row3.get('label', {}).get('en', 'Colour'), 'ROW3_L_TA': row3.get('label', {}).get('ta', 'நிறம்'),
 'ROW3_V_EN': row3.get('value', {}).get('en', d['colour']['en']), 'ROW3_V_TA': row3.get('value', {}).get('ta', d['colour']['ta']),
 'K3_EN': d.get('k3', {}).get('en', d['km']['en']), 'K3_TA': d.get('k3', {}).get('ta', 'ஓடோமீட்டர்'),
 'GHOST': d.get('ghostModel', d['model']['en']),
}
html = open('template.html', encoding='utf8').read()
for k, v in m.items(): html = html.replace(f'__{k}__', v)
assert '__' not in html.replace('__proto__', ''), [l for l in html.splitlines() if '__' in l][:3]
open(sys.argv[2] if len(sys.argv) > 2 else 'index.html', 'w', encoding='utf8').write(html)
print('ok', inr(rupees))
