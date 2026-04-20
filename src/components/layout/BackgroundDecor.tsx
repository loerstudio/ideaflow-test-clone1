// src/components/layout/BackgroundDecor.tsx
//
// Wrapper che monta i layer decorativi globali: dots grid, 3 aurora blobs,
// vignette. Montato UNA VOLTA nel RootLayout.
// Styling e animazioni vivono in globals.css (`.bg-*`).

export default function BackgroundDecor() {
  return (
    <>
      <div aria-hidden className="bg-aurora-1" />
      <div aria-hidden className="bg-aurora-2" />
      <div aria-hidden className="bg-aurora-3" />
      <div aria-hidden className="bg-grid-dots" />
      <div aria-hidden className="bg-vignette" />
    </>
  )
}
