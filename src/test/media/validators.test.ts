// src/test/media/validators.test.ts
import { describe, it, expect } from 'vitest'
import {
  detectKind,
  validateMime,
  validateSize,
  reelsDurationWarning,
  MediaValidationError,
} from '@/lib/media/validators'

describe('detectKind', () => {
  it('riconosce immagini', () => {
    expect(detectKind('image/jpeg')).toBe('image')
    expect(detectKind('image/png')).toBe('image')
    expect(detectKind('image/webp')).toBe('image')
    expect(detectKind('image/gif')).toBe('image')
  })

  it('riconosce video', () => {
    expect(detectKind('video/mp4')).toBe('video')
    expect(detectKind('video/quicktime')).toBe('video')
    expect(detectKind('video/webm')).toBe('video')
  })

  it('rifiuta mime non supportato', () => {
    expect(() => detectKind('application/pdf')).toThrow(MediaValidationError)
    expect(() => detectKind('image/heic')).toThrow(MediaValidationError)
  })
})

describe('validateMime', () => {
  it('accetta mime supportati', () => {
    expect(() => validateMime('image/jpeg')).not.toThrow()
    expect(() => validateMime('video/mp4')).not.toThrow()
  })

  it('rifiuta mime non supportato con codice UNSUPPORTED_MIME', () => {
    try {
      validateMime('audio/mp3')
      expect.fail('avrebbe dovuto throware')
    } catch (err) {
      expect(err).toBeInstanceOf(MediaValidationError)
      expect((err as MediaValidationError).code).toBe('UNSUPPORTED_MIME')
    }
  })
})

describe('validateSize', () => {
  it('accetta immagine sotto 50 MB', () => {
    expect(() => validateSize(10 * 1024 * 1024, 'image')).not.toThrow()
  })

  it('accetta video sotto 500 MB', () => {
    expect(() => validateSize(400 * 1024 * 1024, 'video')).not.toThrow()
  })

  it('rifiuta file vuoto con codice EMPTY_FILE', () => {
    try {
      validateSize(0, 'image')
      expect.fail('avrebbe dovuto throware')
    } catch (err) {
      expect((err as MediaValidationError).code).toBe('EMPTY_FILE')
    }
  })

  it('rifiuta immagine oltre 50 MB con codice FILE_TOO_LARGE', () => {
    try {
      validateSize(60 * 1024 * 1024, 'image')
      expect.fail('avrebbe dovuto throware')
    } catch (err) {
      expect((err as MediaValidationError).code).toBe('FILE_TOO_LARGE')
    }
  })

  it('rifiuta video oltre 500 MB con codice FILE_TOO_LARGE', () => {
    try {
      validateSize(600 * 1024 * 1024, 'video')
      expect.fail('avrebbe dovuto throware')
    } catch (err) {
      expect((err as MediaValidationError).code).toBe('FILE_TOO_LARGE')
    }
  })
})

describe('reelsDurationWarning', () => {
  it('null se durata sotto 90s', () => {
    expect(reelsDurationWarning(60)).toBeNull()
    expect(reelsDurationWarning(89.9)).toBeNull()
  })

  it('warning se durata oltre 90s', () => {
    const w = reelsDurationWarning(120)
    expect(w).not.toBeNull()
    expect(w).toContain('90s')
  })

  it('null se durata mancante', () => {
    expect(reelsDurationWarning(null)).toBeNull()
  })
})
