import os, sys
from PIL import Image, ImageDraw, ImageFont
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
slugs = [u.rstrip('/').split('/')[-1] for u in open(sys.argv[1]).read().split()]
out_name = sys.argv[2] if len(sys.argv) > 2 else 'sheets/sheet.jpg'
TW, TH = 300, 225
out = Image.new('RGB', (1500, len(slugs) * (40 + 2 * TH)), 'black'); d = ImageDraw.Draw(out)
for r, slug in enumerate(slugs):
    y0 = r * (40 + 2 * TH); n_img = len([x for x in os.listdir(f'cars/{slug}/img') if x.endswith('.jpg')])
    d.text((8, y0 + 4), f'{slug} ({n_img} photos)', fill='yellow', font=f)
    for n in range(1, 11):
        p = f'cars/{slug}/img/{n}.jpg'
        if not os.path.exists(p): continue
        im = Image.open(p); im.thumbnail((TW, TH))
        x, y = ((n-1) % 5) * TW, y0 + 40 + ((n-1)//5) * TH
        out.paste(im, (x + (TW-im.width)//2, y + (TH-im.height)//2))
        d.rectangle([x+2, y+2, x+40, y+38], fill='red'); d.text((x+6, y+4), str(n), fill='white', font=f)
out.save(out_name, quality=80)
print(out_name)
