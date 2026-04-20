// src/test/media/paths.test.ts
import { describe, it, expect } from 'vitest'
import {
  extFromMime,
  buildStoragePath,
  buildThumbnailPath,
  buildTempPath,
  buildTempThumbnailPath,
} from '@/lib/media/paths'

const WS_ID    = '11111111-1111-1111-1111-111111111111'
const MEDIA_ID = '22222222-2222-2222-2222-222222222222'

describe('extFromMime', () => {
  it('mappa mime supportati', () => {
    expect(extFromMime('image/jpeg')).toBe('jpg')
    expect(extFromMime('image/png')).toBe('png')
    expect(extFromMime('image/webp')).toBe('webp')
    expect(extFromMime('video/mp4')).toBe('mp4')
    expect(extFromMime('video/quicktime')).toBe('mov')
    expect(extFromMime('video/webm')).toBe('webm')
  })

  it('throws per mime ignoto', () => {
    expect(() => extFromMime('application/pdf')).toThrow(/Mime non supportato/)
  })
})

describe('buildStoragePath', () => {
  it('compone path {workspace_id}/{media_id}.{ext}', () => {
    const p = buildStoragePath(WS_ID, MEDIA_ID, 'image/jpeg')
    expect(p).toBe(`${WS_ID}/${MEDIA_ID}.jpg`)
  })

  it('throws su workspaceId non-uuid', () => {
    expect(() => buildStoragePath('non-uuid', MEDIA_ID, 'image/jpeg')).toThrow(/UUID valido/)
  })

  it('throws su mediaId non-uuid', () => {
    expect(() => buildStoragePath(WS_ID, 'non-uuid', 'image/jpeg')).toThrow(/UUID valido/)
  })
})

describe('buildThumbnailPath', () => {
  it('aggiunge suffisso _thumb.jpg', () => {
    const p = buildThumbnailPath(WS_ID, MEDIA_ID)
    expect(p).toBe(`${WS_ID}/${MEDIA_ID}_thumb.jpg`)
  })
})

describe('buildTempPath', () => {
  it('produce path tmp con id e estensione', () => {
    const p = buildTempPath(MEDIA_ID, 'mp4')
    expect(p).toBe(`/tmp/ideaflow-media-${MEDIA_ID}.mp4`)
  })

  it('throws su estensione con caratteri invalidi (path traversal)', () => {
    expect(() => buildTempPath(MEDIA_ID, '../etc/passwd')).toThrow(/Estensione non valida/)
  })

  it('throws su mediaId non-uuid', () => {
    expect(() => buildTempPath('non-uuid', 'mp4')).toThrow(/UUID valido/)
  })
})

describe('buildTempThumbnailPath', () => {
  it('produce path tmp thumbnail', () => {
    const p = buildTempThumbnailPath(MEDIA_ID)
    expect(p).toBe(`/tmp/ideaflow-media-${MEDIA_ID}_thumb.jpg`)
  })
})
