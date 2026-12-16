import { describe, expect, it } from 'vitest'
import type { Question } from '../domain'
import { fileUrl, getClip, youtubePlayerVars } from './clip'

type Av = Extract<Question, { type: 'audio' | 'video' }>

const audio = (over: Partial<Extract<Question, { type: 'audio' }>> = {}): Av => ({
  type: 'audio',
  points: 100,
  prompt: 'p',
  media: { kind: 'file', src: 'media/a.mp3', start: 10, end: 60 },
  ...over,
})

describe('getClip', () => {
  it('usa inicio y fin del fragmento sin pistas', () => {
    expect(getClip(audio(), 0)).toEqual({ start: 10, limit: 60, stepCount: 0 })
  })

  it('archivo sin inicio ni fin: desde 0 y sin límite', () => {
    const q = audio({ media: { kind: 'file', src: 'a.mp3' } })
    expect(getClip(q, 0)).toEqual({ start: 0, limit: null, stepCount: 0 })
  })

  it('YouTube y vídeo usan su fragmento', () => {
    const v: Av = {
      type: 'video',
      points: 100,
      prompt: 'p',
      media: { kind: 'youtube', videoId: 'dQw4w9WgXcQ', start: 5, end: 9 },
    }
    expect(getClip(v, 0)).toEqual({ start: 5, limit: 9, stepCount: 0 })
  })

  it('con pistas, el límite es el paso actual y el último manda aunque end sea mayor', () => {
    const q = audio({ revealSteps: [46, 50, 58] })
    expect(getClip(q, 0)).toEqual({ start: 10, limit: 46, stepCount: 3 })
    expect(getClip(q, 1).limit).toBe(50)
    expect(getClip(q, 2).limit).toBe(58)
  })

  it('una pista fuera de rango se acota al último paso', () => {
    const q = audio({ revealSteps: [46, 50] })
    expect(getClip(q, 9).limit).toBe(50)
    expect(getClip(q, -1).limit).toBe(46)
  })

  it('las pistas se ignoran en el vídeo', () => {
    const v = {
      type: 'video',
      points: 1,
      prompt: 'p',
      media: { kind: 'file', src: 'v.mp4', end: 20 },
      revealSteps: [5],
    } as unknown as Av
    expect(getClip(v, 0)).toEqual({ start: 0, limit: 20, stepCount: 0 })
  })
})

describe('fileUrl', () => {
  it('antepone la base a las rutas relativas', () => {
    expect(fileUrl('media/a.mp3', '/respardy/')).toBe('/respardy/media/a.mp3')
    expect(fileUrl('/media/a.mp3', '/respardy/')).toBe('/respardy/media/a.mp3')
    expect(fileUrl('a.mp3', '/respardy')).toBe('/respardy/a.mp3')
  })

  it('deja intactas las URL http(s)', () => {
    expect(fileUrl('https://x.org/a.mp3', '/respardy/')).toBe('https://x.org/a.mp3')
    expect(fileUrl('http://x.org/a.mp3', '/respardy/')).toBe('http://x.org/a.mp3')
  })
})

describe('youtubePlayerVars', () => {
  it('sin controles, sin relacionados, sin teclado ni anotaciones', () => {
    expect(youtubePlayerVars('https://x.org')).toMatchObject({
      controls: 0,
      rel: 0,
      disablekb: 1,
      fs: 0,
      iv_load_policy: 3,
      cc_load_policy: 0,
      modestbranding: 1,
      playsinline: 1,
      origin: 'https://x.org',
    })
  })
})
