"""Sahne kayitlari + bolum sesleri -> tek mp4 ve YouTube aciklamasi.

python3 birlestir.py sureler <ses klasoru> <sureler.json>        ses uzunluklarindan sahne surelerini yazar
python3 birlestir.py video <kayit klasoru> <ses klasoru> <hedef.mp4>
Ses dosyalari: <id>.mp3 ya da <id>.wav
"""
import json, subprocess, sys
from pathlib import Path

ANLATIM = json.loads(Path(__file__).with_name('anlatim.json').read_text())
ON, SON = 0.25, 0.55  # her bolumun basinda ve sonunda sessizlik


def sure(yol):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', yol],
                                capture_output=True, text=True, check=True).stdout)


def ses(klasor, ad):
    return next(p for p in (Path(klasor) / f'{ad}.{u}' for u in ('mp3', 'wav')) if p.exists())


if sys.argv[1] == 'sureler':
    d = {s['id']: round(ON + sure(ses(sys.argv[2], s['id'])) + SON, 3) for s in ANLATIM}
    Path(sys.argv[3]).write_text(json.dumps(d, indent=1)); print(d, 'toplam', round(sum(d.values()), 1))
else:
    kayit, sesler, hedef = Path(sys.argv[2]), sys.argv[3], Path(sys.argv[4])
    girdi, suzgec, t, satir = [], [], 0.0, []
    for n, s in enumerate(ANLATIM):
        v = kayit / f"{s['id']}.mp4"; u = sure(v)
        girdi += ['-i', v, '-i', ses(sesler, s['id'])]
        suzgec.append(f'[{2 * n}:v]setpts=PTS-STARTPTS[v{n}];[{2 * n + 1}:a]aresample=48000,aformat=channel_layouts=stereo,'
                      f'adelay={int(ON * 1000)}:all=1,apad,atrim=0:{u:.4f},asetpts=PTS-STARTPTS[a{n}]')
        satir.append(f"{int(t) // 60}:{int(t) % 60:02d} {s['baslik']}"); t += u
    zincir = ''.join(f'[v{n}][a{n}]' for n in range(len(ANLATIM)))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *girdi, '-filter_complex',
                    ';'.join(suzgec) + f';{zincir}concat=n={len(ANLATIM)}:v=1:a=1[v][h];[h]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]',
                    '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'fast', '-crf', '19', '-pix_fmt', 'yuv420p',
                    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', hedef], check=True)
    hedef.with_suffix('.txt').write_text(
        'Akıllı Klinik · Web ve Mobil Arayüz Tasarımı\nGrafik Animasyon 1 final projesi, Akdeniz Üniversitesi\n\n'
        'Bölümler\n' + '\n'.join(satir) + '\n\nKlinik, kişi ve iletişim bilgileri örnektir.\n')
    print(f'{hedef.name}: {sure(hedef):.1f} sn ({t:.1f} beklenen), {hedef.stat().st_size / 1048576:.1f} MB\n' + '\n'.join(satir))
