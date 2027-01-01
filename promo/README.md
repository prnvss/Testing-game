# Promo film

`dist/tj-frames-x-ps-sites-promo.mp4`: 41 seconds, 1920 x 1080, 60 frames a second, with sound.

- `film.html` is the picture. Open it in a browser to play it silently, or add `#12.5` to the address to hold one moment. All words and timings are in this file.
- `sound.py` makes the music and sound effects from scratch. No samples or outside music are used.
- `render.cjs` turns the page into video. `img/` holds screenshots of the Store Studio designs and the Barber X demo; `fonts/` are all SIL Open Font License.

Rebuild (needs Playwright, ffmpeg, and Python with numpy, scipy and numba):

```bash
cd promo && node render.cjs film picture.mp4 && python3 sound.py score.wav
ffmpeg -i picture.mp4 -i score.wav -c:v copy -c:a aac -b:a 320k -aac_pns 0 -aac_is 0 -movflags +faststart dist/tj-frames-x-ps-sites-promo.mp4
```

Check part of the film quickly with `node render.cjs sheet <from> <to> <step> out.jpg`. If a cut moves in `film.html`, move its sound in `sound.py` too: both use the same times in seconds.

The six shots of real sites (drag, style, scroll, animate, find, sell) and the "100,000+ impressions reached" count are spliced in by `CUTS`, which is listed in all three files. Scenes before and after keep their own clock, so changing a shot's length means changing it in each list.

## The song cut (`us/`)

A second promo, 43.5 seconds, cut to a song at 143 beats a minute. `us/film.html` is the picture and `us/sound.py` edits the song and adds the design sounds; both count in beats of the edit.

The song and the finished film are not in this repository because the music belongs to its owners. With your own licensed copy as a 48 kHz stereo WAV:

```bash
python3 us/sound.py song.wav mix.wav
FILM=us/film.html node render.cjs film picture.mp4
ffmpeg -i picture.mp4 -i mix.wav -c:v copy -c:a aac -b:a 320k -aac_pns 0 -aac_is 0 -movflags +faststart promo.mp4
```
