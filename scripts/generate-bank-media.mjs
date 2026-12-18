/**
 * Genera los medios propios de los bancos incluidos (public/media/banco-*).
 *
 * Todo se sintetiza aquí (tonos puros, figuras geométricas): no hay material de terceros.
 * Obra del proyecto Respardy, dedicada al dominio público (CC0 1.0). Ver public/media/LICENCIA.md.
 *
 * Uso: node scripts/generate-bank-media.mjs
 * El vídeo dibuja cada fotograma en un canvas de Chromium (el de Playwright) y lo codifica a
 * WebM VP9 con el ffmpeg mínimo que instala Playwright (~/.cache/ms-playwright/ffmpeg-*).
 */
import { spawn } from 'node:child_process'
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { chromium } from '@playwright/test'

const OUT = join(import.meta.dirname, '..', 'public', 'media')
const RATE = 11025

// ── Audio ────────────────────────────────────────────────────────────────

const tone = (freq, seconds, volume = 0.6) => {
  const n = Math.floor(RATE * seconds)
  const fade = Math.floor(RATE * 0.02)
  return Array.from({ length: n }, (_, i) => {
    const env = Math.min(1, i / fade, (n - i) / fade)
    return Math.sin((2 * Math.PI * freq * i) / RATE) * volume * env
  })
}
const silence = (seconds) => new Array(Math.floor(RATE * seconds)).fill(0)

/** WAV mono de 8 bits. */
function wav(samples) {
  const data = Buffer.from(samples.map((s) => Math.round(128 + 127 * Math.max(-1, Math.min(1, s)))))
  const h = Buffer.alloc(44)
  h.write('RIFF', 0)
  h.writeUInt32LE(36 + data.length, 4)
  h.write('WAVEfmt ', 8)
  h.writeUInt32LE(16, 16)
  h.writeUInt16LE(1, 20) // PCM
  h.writeUInt16LE(1, 22) // mono
  h.writeUInt32LE(RATE, 24)
  h.writeUInt32LE(RATE, 28)
  h.writeUInt16LE(1, 32)
  h.writeUInt16LE(8, 34)
  h.write('data', 36)
  h.writeUInt32LE(data.length, 40)
  return Buffer.concat([h, data])
}

const C_MAJOR = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25]
const save = (name, content) => writeFileSync(join(OUT, name), content)

function audio() {
  // Escala ascendente de 8 notas (4 s)
  save('banco-escala-sube.wav', wav(C_MAJOR.flatMap((f) => tone(f, 0.5))))
  // Tres notas descendentes (3 s)
  save('banco-notas-bajan.wav', wav([523.25, 392.0, 261.63].flatMap((f) => tone(f, 1))))
  // Cinco pitidos iguales separados por silencios (5 s)
  save(
    'banco-pitidos.wav',
    wav(Array.from({ length: 5 }, () => [...tone(880, 0.3), ...silence(0.7)]).flat()),
  )
}

// ── Imágenes SVG ─────────────────────────────────────────────────────────

function polygon(sides, color, name) {
  const pts = Array.from({ length: sides }, (_, k) => {
    const a = -Math.PI / 2 + (k * 2 * Math.PI) / sides
    return `${(100 + 70 * Math.cos(a)).toFixed(1)},${(100 + 70 * Math.sin(a)).toFixed(1)}`
  }).join(' ')
  save(
    name,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="Figura geométrica"><rect width="200" height="200" fill="#fafafa"/><polygon points="${pts}" fill="${color}" stroke="#111" stroke-width="4"/></svg>\n`,
  )
}

function images() {
  polygon(5, '#1976d2', 'banco-figura-1.svg') // pentágono
  polygon(6, '#388e3c', 'banco-figura-2.svg') // hexágono
  polygon(8, '#f57c00', 'banco-figura-3.svg') // octógono
}

// ── Vídeo ────────────────────────────────────────────────────────────────

const FPS = 10
const VIDEOS = [
  // cuatro cuadrados que aparecen uno cada 0,8 s
  { name: 'banco-cuadrados.webm', frames: 32 },
  // un círculo que cruza la pantalla y acaba en verde
  { name: 'banco-circulo.webm', frames: 30 },
  // un triángulo que gira
  { name: 'banco-triangulo.webm', frames: 30 },
]

/** Se ejecuta en el navegador: dibuja el fotograma `i` del vídeo `name` y devuelve un JPEG en base64. */
function drawFrame({ name, i }) {
  const c = document.createElement('canvas')
  c.width = 320
  c.height = 180
  const g = c.getContext('2d')
  const COLORS = ['#d32f2f', '#1976d2', '#388e3c', '#f57c00']
  g.fillStyle = '#f5f5f5'
  g.fillRect(0, 0, 320, 180)
  if (name === 'banco-cuadrados.webm') {
    const shown = Math.min(4, 1 + Math.floor(i / 8))
    for (let k = 0; k < shown; k++) {
      g.fillStyle = COLORS[k]
      g.fillRect(30 + k * 70, 60, 50, 50)
    }
  } else if (name === 'banco-circulo.webm') {
    g.fillStyle = i < 10 ? COLORS[0] : i < 20 ? COLORS[1] : COLORS[2]
    g.beginPath()
    g.arc(30 + (260 * i) / 29, 90, 28, 0, 2 * Math.PI)
    g.fill()
  } else {
    g.fillStyle = COLORS[1]
    g.beginPath()
    for (let k = 0; k < 3; k++) {
      const a = i * 0.25 + (k * 2 * Math.PI) / 3
      g[k === 0 ? 'moveTo' : 'lineTo'](160 + 60 * Math.cos(a), 90 + 60 * Math.sin(a))
    }
    g.fill()
  }
  return c.toDataURL('image/jpeg', 0.95).split(',')[1]
}

function ffmpegPath() {
  const base = join(homedir(), '.cache', 'ms-playwright')
  const dir = readdirSync(base).find((d) => d.startsWith('ffmpeg-'))
  if (!dir)
    throw new Error('No hay ffmpeg de Playwright: ejecuta «npx playwright install chromium»')
  return join(base, dir, 'ffmpeg-linux')
}

async function video() {
  const browser = await chromium.launch()
  const page = await browser.newPage()
  const ffmpeg = ffmpegPath()
  for (const { name, frames } of VIDEOS) {
    const p = spawn(
      ffmpeg,
      [
        '-y',
        '-loglevel',
        'error',
        '-f',
        'image2pipe',
        '-c:v',
        'mjpeg',
        '-framerate',
        String(FPS),
        '-i',
        'pipe:0',
        '-c:v',
        'libvpx-vp9',
        '-b:v',
        '0',
        '-crf',
        '40',
        '-pix_fmt',
        'yuv420p',
        join(OUT, name),
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    )
    const done = new Promise((resolve, reject) =>
      p.on('exit', (code) =>
        code === 0 ? resolve() : reject(new Error(`ffmpeg falló con ${name}`)),
      ),
    )
    for (let i = 0; i < frames; i++) {
      const b64 = await page.evaluate(`(${drawFrame.toString()})(${JSON.stringify({ name, i })})`)
      p.stdin.write(Buffer.from(b64, 'base64'))
    }
    p.stdin.end()
    await done
  }
  await browser.close()
}

mkdirSync(OUT, { recursive: true })
audio()
images()
await video()
console.log('Medios generados en', OUT)
