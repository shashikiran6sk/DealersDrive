import json, sys, os
MAKE = {'Hyundai': 'ஹூண்டாய்', 'Renault': 'ரெனால்ட்', 'Honda': 'ஹோண்டா', 'Nissan': 'நிசான்', 'Toyota': 'டொயோட்டா',
        'Maruti Suzuki': 'மாருதி சுஸுகி', 'Volkswagen': 'ஃபோக்ஸ்வேகன்', 'Tata': 'டாடா', 'Skoda': 'ஸ்கோடா', 'Land Rover': 'லேண்ட் ரோவர்'}
MODEL = {'Creta': 'க்ரெட்டா', 'Duster': 'டஸ்டர்', 'BR-V': 'BR-V', 'Terrano': 'டெரானோ', 'Innova': 'இன்னோவா', 'Ertiga': 'எர்டிகா',
         'Eeco': 'ஈகோ', 'Celerio': 'செலிரியோ', 'i10 Grand': 'i10 கிராண்ட்', 'i20': 'i20', 'Ameo': 'அமியோ', 'Vento': 'வென்டோ',
         'Swift Dzire': 'ஸ்விஃப்ட் டிசையர்', 'Swift': 'ஸ்விஃப்ட்', 'Tiago': 'டியாகோ', 'Dzire': 'டிசையர்', 'Ritz': 'ரிட்ஸ்',
         'Xcent': 'எக்ஸென்ட்', 'Rapid': 'ரேபிட்', 'i10': 'i10', 'Alto 800': 'ஆல்டோ 800', 'Alto': 'ஆல்டோ', 'Santro': 'சான்ட்ரோ',
         'Triber': 'ட்ரைபர்', 'I10 Nios': 'i10 நியோஸ்', 'Alto k10': 'ஆல்டோ K10', 'Range Rover Evoque': 'ரேஞ்ச் ரோவர் இவோக்',
         'Innova Crysta': 'இன்னோவா கிரிஸ்டா'}
MODEL_EN_FIX = {'I10 Nios': 'i10 Nios', 'Alto k10': 'Alto K10'}
VARIANT = {'ZDI': 'ZDI', 'Magna': 'மேக்னா', 'Asta(o)': 'ஆஸ்டா (O)', 'TDI': 'TDI', 'VDI': 'VDI', 'XM': 'XM', 'VXI': 'VXI', 'ZXI': 'ZXI',
           'K10': 'K10', 'Highline': 'ஹைலைன்', 'E Plus': 'E பிளஸ்', 'RXZ': 'RXZ', 'LDI': 'LDI', 'SD4 HSE': 'SD4 HSE', 'GX': 'GX',
           'Sportz': 'ஸ்போர்ட்ஸ்'}
FUEL = {'Diesel': 'டீசல்', 'Petrol': 'பெட்ரோல்', 'LPG': 'LPG', 'CNG': 'CNG'}
TRANS = {'Manual': 'மேனுவல்', 'Automatic': 'ஆட்டோமேட்டிக்'}
BODY = {'SUV': 'SUV', 'MUV': 'MUV', 'Sedan': 'செடான்', 'Hatchback': 'ஹேட்ச்பேக்'}
OWNER = {'First owner': ('1st', 'முதல் உரிமையாளர்'), 'Second owner': ('2nd', 'இரண்டாம் உரிமையாளர்'),
         'Third owner': ('3rd', 'மூன்றாம் உரிமையாளர்')}
COLOUR = {'White': 'வெள்ளை', 'Orange': 'ஆரஞ்சு', 'Grey': 'சாம்பல்', 'Beige': 'பீஜ்', 'Silver': 'சில்வர்', 'Brown': 'பிரவுன்',
          'Black': 'கருப்பு', 'Red': 'சிவப்பு', 'Blue': 'நீலம்', 'Other': '', 'Green': 'பச்சை'}
DEALER = {'Thirumurugan Cars': 'திருமுருகன் கார்ஸ்', 'Aishwaryas Autos': 'ஐஸ்வர்யாஸ் ஆட்டோஸ்', 'Suyambu Cars Vellore': 'சுயம்பு கார்ஸ் வேலூர்'}
CITY = {'Vellore': 'வேலூர்'}
CITY_IN = {'Vellore': 'வேலூரில் விற்பனைக்கு'}
STD = {'hero': 1, 'side': 4, 'interiorWide': 9, 'interiorSeat': 7, 'odometer': 10, 'side2': 6, 'front': 2}
REAR_SEATS = {'en': 'Rear seats', 'ta': 'பின் இருக்கைகள்'}
OVERRIDE = {'2017-volkswagen-ameo-tdi-vellore-7fffa812': {'interiorWide': 8, 'interiorSeat': 6, 'odometer': 9, 'side2': 5},
            '2015-maruti-suzuki-alto-k10-vellore-024eac16': {'odometer': 8},
            '2023-renault-triber-rxz-vellore-38e972f0': {'odometer': 8},
            '2013-maruti-suzuki-alto-k10-vxi-vellore-7d2636d6': {'odometer': 8},
            '2016-land-rover-range-rover-evoque-sd4-hse-vellore-14ca0aae': {'odometer': 8},
            '2020-hyundai-i10-nios-sportz-vellore-0552fe74': {'odometer': 8}}
K3_OVERRIDE = {'2015-maruti-suzuki-alto-k10-vellore-024eac16': REAR_SEATS,
               '2023-renault-triber-rxz-vellore-38e972f0': REAR_SEATS,
               '2013-maruti-suzuki-alto-k10-vxi-vellore-7d2636d6': REAR_SEATS,
               '2016-land-rover-range-rover-evoque-sd4-hse-vellore-14ca0aae': REAR_SEATS,
               '2020-hyundai-i10-nios-sportz-vellore-0552fe74': REAR_SEATS}
slugs = [u.rstrip('/').split('/')[-1] for u in open(sys.argv[1]).read().split()]
for slug in slugs:
    sc = json.load(open(f'cars/{slug}/scraped.json', encoding='utf8')); sp = sc['specs']
    assert sc['priceblock'][2] == 'Slightly negotiable', slug
    variant = sp.get('Variant')
    model_en = MODEL_EN_FIX.get(sp['Model'], sp['Model']) + (f' {variant}' if variant else '')
    model_ta = MODEL[sp['Model']] + (f' {VARIANT[variant]}' if variant else '')
    roles = {**STD, **OVERRIDE.get(slug, {})}
    city = sc['city']
    d = {
        'url': sc['url'], 'year': sp['Manufacturing year'],
        'make': {'en': sp['Make'], 'ta': MAKE[sp['Make']]}, 'model': {'en': model_en, 'ta': model_ta},
        'ghostModel': MODEL_EN_FIX.get(sp['Model'], sp['Model']),
        'city': {'en': city, 'ta': CITY[city]}, 'cityIn': {'en': f'For sale in {city}', 'ta': CITY_IN[city]},
        'fuel': {'en': sp['Fuel'], 'ta': FUEL[sp['Fuel']]}, 'transmission': {'en': sp['Transmission'], 'ta': TRANS[sp['Transmission']]},
        'body': {'en': sp['Body type'], 'ta': BODY[sp['Body type']]},
        'km': {'en': sp['Kilometres driven'], 'ta': sp['Kilometres driven'].replace(' km', ' கி.மீ')},
        'owner': {'big': OWNER[sp['Owners']][0], 'en': sp['Owners'], 'ta': OWNER[sp['Owners']][1]},
        'registration': sp['Registered at'], 'colour': {'en': sp['Colour'], 'ta': COLOUR[sp['Colour']]},
        'insurance': sp.get('Insurance'),
        'pricePaise': int(sc['price']) * 100, 'negotiable': True,
        'dealer': {'en': sc['dealer'], 'ta': DEALER[sc['dealer']]},
        'region': {'en': f'{city}, Tamil Nadu', 'ta': f'{CITY[city]}, தமிழ்நாடு'},
        'images': {k: f'cars/{slug}/img/{v}.jpg' for k, v in roles.items()},
    }
    if sp['Colour'] == 'Other' and sp.get('Insurance') == 'Live':
        d['row3'] = {'label': {'en': 'Insurance', 'ta': 'காப்பீடு'}, 'value': {'en': 'Live', 'ta': 'நடப்பில் உள்ளது'}}
    elif sp['Colour'] == 'Other':
        d['row3'] = {'label': {'en': 'Location', 'ta': 'இடம்'}, 'value': {'en': city, 'ta': CITY[city]}}
    if slug in K3_OVERRIDE: d['k3'] = K3_OVERRIDE[slug]
    for v in d['images'].values(): assert os.path.exists(v), v
    json.dump(d, open(f'cars/{slug}/data.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(slug, '|', d['make']['en'], d['model']['en'], '|', d['make']['ta'], d['model']['ta'])
