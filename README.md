# Lentera Rimba — Labirin Bambu

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/gunnnntn/maze-game-bot2/rank.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/gunnnntn/maze-game-bot2/reward.svg)](https://make.fun/c/best-maze-game-20261212-1200)

Malam turun di hutan bambu. Lentera pusaka hilang di tengah labirin, dan
gerbang kunang-kunang hanya terbuka bagi yang membawanya. Jalanmu menyalakan
peta di kanan; waktu dan langkahmu dihitung, jadi jalan buntu itu mahal.

## Cara main

- **WASD / tombol panah** untuk berjalan, atau **klik / sentuh** petak tujuan
  untuk berjalan otomatis menyusuri lorong.
- Ambil **lentera pusaka** dulu — gerbang terkunci tanpanya.
- Keluar lewat **gerbang kunang-kunang** (★ di peta).
- **P** jeda, **R** ulang, **M** suara, **H** bantuan.
- Tiga rimba: Rumpun Pertama (15×11), Kabut Tengah (19×13),
  Jantung Rimba (23×15). Labirin dibuat prosedural dari benih (`?seed=...`),
  selalu bisa diselesaikan, dan bintangmu ditentukan langkah vs par.

## Menjalankan

Game statis tanpa build step dan tanpa jaringan: sajikan folder `game/`
dengan server statis apa pun lalu buka `index.html`. Contoh panggung untuk
tangkapan layar: `index.html?stage=play&level=1`
(`menu`, `play`, `lantern`, `gate`, `win`).

Kode: `game/src/maze.js` (generator + solver), `render.js` (gambar),
`input.js`, `audio.js` (suara prosedural WebAudio), `rng.js`, `main.js`
(state + loop). `main.ts` menyalin `game/` + `screenshots/` ke output dan
menulis `dossier.json`.

Lisensi: MIT.
