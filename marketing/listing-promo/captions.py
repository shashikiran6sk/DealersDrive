import json, re, os, sys
def inr(n):
    s = str(n); head, tail = s[:-3], s[-3:]; parts = []
    while len(head) > 2: parts.insert(0, head[-2:]); head = head[:-2]
    if head: parts.insert(0, head)
    return ','.join(parts + [tail]) if parts else tail
tag = lambda s: '#' + re.sub(r'[^0-9A-Za-z]', '', s)
slugs = [u.rstrip('/').split('/')[-1] for u in open(sys.argv[1] if len(sys.argv) > 1 else 'all-urls.txt').read().split()]
os.makedirs('captions', exist_ok=True)
allmd = ['# Instagram captions — Dealers-Drive promo videos\n']
for i, slug in enumerate(slugs, 1):
    d = json.load(open(f'cars/{slug}/data.json', encoding='utf8'))
    sc = json.load(open(f'cars/{slug}/scraped.json', encoding='utf8'))
    rupees = d['pricePaise'] // 100; price = '₹' + inr(rupees)
    name_en = f"{d['year']} {d['make']['en']} {d['model']['en']}"
    name_ta = f"{d['year']} {d['make']['ta']} {d['model']['ta']}"
    ins_live = sc['specs'].get('Insurance') == 'Live'
    en = [
        f"🚗 {name_en} for sale in {d['city']['en']}",
        f"💰 {price} — dealer price, slightly negotiable",
        "",
        f"⛽ {d['fuel']['en']} · ⚙️ {d['transmission']['en']} · {d['body']['en']}",
        f"🛣️ {d['km']['en']} · 👤 {d['owner']['en']}",
        (f"🎨 {d['colour']['en']} · " if d['colour']['en'] != 'Other' else '') + f"📋 Registered at {d['registration']}",
    ]
    if ins_live: en.append("🛡️ Insurance: Live")
    dup = d['dealer']['en'].endswith(d['city']['en'])
    where_en = 'Tamil Nadu' if dup else d['region']['en']
    where_ta = 'தமிழ்நாடு' if dup else d['region']['ta']
    en += ["", f"🏪 {d['dealer']['en']}, {where_en}",
           "📲 Scan the QR code in the video or find this car on dealers-drive.com to enquire."]
    ta = [
        f"🚗 {name_ta} — {d['cityIn']['ta']}",
        f"💰 {price} — டீலர் விலை, சற்று பேரம் பேசலாம்",
        "",
        f"⛽ {d['fuel']['ta']} · ⚙️ {d['transmission']['ta']} · {d['body']['ta']}",
        f"🛣️ {d['km']['ta']} · 👤 {d['owner']['ta']}",
        (f"🎨 {d['colour']['ta']} · " if d['colour']['en'] != 'Other' else '') + f"📋 பதிவு: {d['registration']}",
    ]
    if ins_live: ta.append("🛡️ காப்பீடு: நடப்பில் உள்ளது")
    ta += ["", f"🏪 {d['dealer']['ta']}, {where_ta}",
           "📲 வீடியோவில் உள்ள QR கோடை ஸ்கேன் செய்யவும் அல்லது dealers-drive.com-ல் இந்த காரைப் பார்த்து விசாரிக்கவும்."]
    model = {'Alto': 'Alto K10'}.get(d['ghostModel'], d['ghostModel']) if d['model']['en'] == 'Alto K10' else d['ghostModel']
    band = '#CarsUnder5Lakh' if rupees < 500000 else ('#CarsUnder10Lakh' if rupees < 1000000 else None)
    tags = ['#DealersDrive', tag(d['make']['en']), tag(d['make']['en'] + model), tag(model) + 'ForSale',
            f"#Used{tag(model)[1:]}", '#UsedCars', '#UsedCarsVellore', '#VelloreCars', '#SecondHandCars',
            '#UsedCarsTamilNadu', f"#{d['fuel']['en']}Cars", f"#{tag(d['body']['en'])[1:]}", band,
            f"#{d['transmission']['en']}Cars" if d['transmission']['en'] == 'Automatic' else None,
            '#Vellore', '#TamilNadu', '#பழையகார்', '#வேலூர்']
    seen = []; [seen.append(t) for t in tags if t and t.lower() not in [s.lower() for s in seen]]
    cap = '\n'.join(en) + '\n\n' + '\n'.join(ta) + '\n\n' + ' '.join(seen)
    assert len(cap) <= 2200 and len(seen) <= 30, (slug, len(cap))
    open(f'captions/{slug}.txt', 'w', encoding='utf8').write(cap + '\n')
    allmd.append(f"## {i}. {name_en} — {price}\n\nVideo: `{slug}.mp4`\n\n```\n{cap}\n```\n")
open(sys.argv[2] if len(sys.argv) > 2 else 'instagram-captions.md', 'w', encoding='utf8').write('\n'.join(allmd))
print(len(slugs), 'captions')
