# joins the rendered parts, adds the mix, writes: master (all, big), a light 720p file of the whole film, and full-quality pieces
# of at most 62 MB cut at chapter doors.  finish.py join | light | pieces
import subprocess as sp, json, sys, os
O = '/home/user/wydk/longform/samurai/out/'; T = json.load(open('/home/user/claude-shorts-/remotion/src/wydk/samurai_tl.json')); N = round(T['end'] * 30); ff = lambda *a: sp.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
LIM = 'aresample=192000,alimiter=limit=.70:attack=2:release=60:level=0,aresample=48000'   # headroom for the AAC encoder
cnt = lambda f: int(sp.run(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip().strip(','))
if sys.argv[1] == 'join':
    P = [f'p{i:02d}.mp4' for i in range(16)]; open(O + 'l.txt', 'w').write(''.join(f"file '{p}'\n" for p in P)); c = [cnt(O + p) for p in P]; print(c, sum(c), N); assert sum(c) == N
    ff('-f', 'concat', '-safe', '0', '-i', O + 'l.txt', '-i', O + 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'pcm_s16le', O + 'master.mov'); print('master', cnt(O + 'master.mov'))
if sys.argv[1] == 'light':
    a = ['-i', O + 'master.mov', '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-preset', 'medium', '-b:v', '690k', '-pix_fmt', 'yuv420p', '-tune', 'animation', '-passlogfile', O + 'lp']
    ff(*a, '-pass', '1', '-an', '-f', 'null', '-'); ff(*a, '-pass', '2', '-af', LIM, '-c:a', 'aac', '-aac_pns', '0', '-aac_tns', '0', '-b:a', '136k', '-movflags', '+faststart', O + 'light.mp4'); print('light', os.path.getsize(O + 'light.mp4') / 1e6)
if sys.argv[1] == 'pieces':
    i, a, b = int(sys.argv[2]), *[float(x) for x in sys.argv[3:5]]; f = O + f'piece{i}.mp4'; br = min(6000, int(60e6 * 8 / (b - a) / 1000 - 200))
    ff('-ss', f'{a:.4f}', '-i', O + 'master.mov', '-t', f'{b - a:.4f}', '-c:v', 'libx264', '-preset', 'medium', '-tune', 'animation', '-crf', '17', '-maxrate', f'{br}k', '-bufsize', f'{br * 2}k', '-pix_fmt', 'yuv420p', '-af', LIM, '-c:a', 'aac', '-aac_pns', '0', '-aac_tns', '0', '-b:a', '192k', '-movflags', '+faststart', f); print(i, os.path.getsize(f) / 1e6, cnt(f), br)
