import json, os, subprocess, sys
import cv2
from PIL import Image
urls = [u for u in open(sys.argv[1]).read().split()]
name = sys.argv[2] if len(sys.argv) > 2 else 'qa'
T = ['2', '6', '10', '13', '17.6', '19.9']
def run(*a): return subprocess.run(a, capture_output=True, text=True, check=True).stdout.strip()
scenes = Image.new('RGB', (6 * 200, len(urls) * 356), 'black')
odo = Image.new('RGB', (3 * 228, len(urls) * 300), 'black')
ok_all = True
for r, url in enumerate(urls):
    s = url.rstrip('/').split('/')[-1]; f = f'out/{s}.mp4'
    dur = run('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f)
    aud = run('ffprobe', '-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=codec_name', '-of', 'csv=p=0', f)
    run('ffmpeg', '-loglevel', 'error', '-y', '-ss', '19.9', '-i', f, '-frames:v', '1', f'qa/{s}-end.png')
    qr = cv2.QRCodeDetector().detectAndDecode(cv2.imread(f'qa/{s}-end.png'))[0]
    good = dur.startswith('20.0') and aud == 'aac' and qr == url
    ok_all &= good
    print('OK ' if good else 'BAD', dur, aud, 'QR-ok' if qr == url else f'QR-BAD:{qr}', s)
    for c, t in enumerate(T):
        p = f'qa/{s}-{t}.jpg'
        run('ffmpeg', '-loglevel', 'error', '-y', '-ss', t, '-i', f, '-frames:v', '1', '-vf', 'scale=200:-1', p)
        scenes.paste(Image.open(p).convert('RGB').resize((200, 356)), (c * 200, r * 356))
    for c, t in enumerate(['8.8', '10', '11.2']):
        p = f'qa/{s}-odo-{t}.png'
        run('ffmpeg', '-loglevel', 'error', '-y', '-ss', t, '-i', f, '-frames:v', '1', '-vf', 'crop=456:600:552:1090,scale=228:300', p)
        odo.paste(Image.open(p).convert('RGB'), (c * 228, r * 300))
scenes.save(f'qa/{name}-scenes.jpg', quality=82)
odo.save(f'qa/{name}-odo.jpg', quality=85)
print('ALL OK' if ok_all else 'SOME FAILED', f'qa/{name}-scenes.jpg', f'qa/{name}-odo.jpg')
