import json, sys, subprocess, os
API = 'https://api.dealers-drive.com/v1/vehicles/'
def get(url):
    return subprocess.run(['curl','-sS','--fail','--retry','4','--retry-all-errors','--retry-delay','2',url],capture_output=True,check=True).stdout
for url in open(sys.argv[1] if len(sys.argv) > 1 else 'urls.txt').read().split():
    slug = url.rstrip('/').split('/')[-1]
    d = f'cars/{slug}'; os.makedirs(d+'/img', exist_ok=True)
    v = json.loads(get(API + slug))
    if v.get('availability') != 'AVAILABLE':
        print(f'WARNING {slug}: availability is {v.get("availability")}', flush=True)
    specs = {s['label']: s['value'] for s in v['specs']}
    images = [im['url'] for im in v['images']]
    info = {'url': url, 'slug': slug, 'name': v['title'], 'specs': specs,
            'priceblock': ['Dealer price', v['priceLabel'], v['negotiabilityLabel']],
            'price': v['facts']['pricePaise'] // 100, 'dealer': v['dealer']['name'], 'city': v['dealer']['city'],
            'availability': v.get('availability'), 'images': images}
    json.dump(info, open(d+'/scraped.json','w'), ensure_ascii=False, indent=1)
    for n, im in enumerate(images, 1):
        src = im.replace('/1024.webp','/1600.webp')
        open(f'{d}/img/{n}.webp','wb').write(get(src))
        subprocess.run(['ffmpeg','-loglevel','error','-y','-i',f'{d}/img/{n}.webp','-vf',"scale='min(1600,iw)':-2",'-q:v','3',f'{d}/img/{n}.jpg'],check=True)
        os.remove(f'{d}/img/{n}.webp')
    print(slug, len(images), info['price'], info['dealer'], specs, info['priceblock'][1:], flush=True)
