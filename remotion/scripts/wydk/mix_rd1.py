# 朗読#1 sound: narration + the owner's music-box BGM (2:00, looped with 4 s crossfades), ducked under the voice.
# Per the script's notes: the music fades out at "七時半。居間で、電話が鳴りはじめました" (ch.7) and comes back softly
# at "真理さん。毎朝、ありがとうね" (ch.9). Old-TV on/off sounds from the owner's ElevenLabs library.
import json, subprocess, wave, numpy as np
SR = 48000
T = json.load(open('/home/user/claude-shorts-/remotion/src/wydk/roudoku1_timeline.json')); END = T['end']; N = int(END * SR)
ld = lambda p: np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).copy()
rms = lambda x: float(np.sqrt((x[np.abs(x).max(1) > 1e-4] ** 2).mean()))
nar = np.pad(ld('voice/narration.wav'), ((0, N), (0, 0)))[:N]; vr = rms(nar)
m = ld('voice/bgm_musicbox.mp3'); XF = int(4 * SR)
w = np.linspace(0, 1, XF, dtype=np.float32)[:, None]
bgm = m.copy()
while len(bgm) < N + SR:
    tail = bgm[-XF:] * (1 - w) + m[:XF] * w
    bgm = np.concatenate([bgm[:-XF], tail, m[XF:]])
bgm = bgm[:N] / rms(m) * vr
# ducking: music sits about -21 dB under the voice while someone speaks, -13 dB in the pauses (smoothed)
mono = np.abs(nar.mean(1)); hop = 480
env = np.array([mono[i:i + hop].max() for i in range(0, N, hop)])
speak = (env > vr * .08).astype(np.float32)
k = np.ones(60) / 60; speak = np.clip(np.convolve(speak, k, 'same') * 1.6, 0, 1)   # about 0.6 s smoothing, held a little
gain_db = -13 - 8 * speak
g = np.repeat(10 ** (gain_db / 20), hop)[:N]
cap = lambda s: next(c['a'] for c in T['caps'] if c['t'].startswith(s))
off_t, on_t = cap('七時半。'), cap('「真理さん。毎朝')
tt = np.arange(N) / SR
g *= np.clip(1 - (tt - (off_t - .3)) / 1.5, 0, 1) * (tt < on_t) + np.clip((tt - on_t) / 6, 0, 1) * (tt >= on_t)
g *= np.minimum(1, tt / 2.5) * np.minimum(1, (END - tt) / 3)
out = nar + bgm * g[:, None]
def sfx(p, t, db, d=None):
    x = ld(p); x = x[:int(d * SR)] if d else x; x = x * np.minimum(1, (len(x) - np.arange(len(x))) / SR / .1)[:, None]
    a = int(t * SR); out[a:a + len(x)] += (x / rms(x) * vr * 10 ** (db / 20))[:N - a]
L = '/home/user/claude-shorts-/assets/sfx/elevenlabs'
sfx(f'{L}/pa_static.mp3', 0.05, -26, .7)           # the TV warms up
sfx(f'{L}/speaker_cutoff.mp3', END - 1.3, -22, 1.0) # the TV switches off
mix = out / max(1, np.abs(out).max() / .9)
with wave.open('mix_rd1.wav', 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((mix * 32767).astype('<i2').tobytes())
print('off', round(off_t, 1), 'on', round(on_t, 1), 'end', END)
