/*
  Build a single-file email HTML rendered from EmailApp.tsx.
  - Server render React to string
  - Inline minimal styles (already inline in component)
  - Embed images as data URLs if provided
  - Output to dist/email.html
*/
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import EmailApp from '../src/App'

function toDataUrl(filePath: string | undefined): string | undefined {
  if (!filePath) return undefined
  try {
    const abs = resolve(process.cwd(), filePath)
    const buf = readFileSync(abs)
    const ext = abs.split('.').pop()?.toLowerCase()
    const mime = ext === 'svg' ? 'image/svg+xml' : ext === 'png' ? 'image/png' : 'application/octet-stream'
    const b64 = buf.toString('base64')
    return `data:${mime};base64,${b64}`
  } catch {
    return undefined
  }
}

const token = process.env.TOKEN || '{{ .Token }}'
const bgUrl = toDataUrl('src/assets/bg.svg')
const logoUrl = toDataUrl('src/assets/logo.svg')

const appHtml = renderToString(React.createElement(EmailApp, { token, bgUrl, logoUrl }))

const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Loom Login Code</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f6f6;">
    <div style="width:100%;display:flex;justify-content:center;align-items:center;padding:24px 0;">${appHtml}</div>
  </body>
</html>`

const outDir = resolve(process.cwd(), 'dist')
mkdirSync(outDir, { recursive: true })
const outFile = resolve(outDir, 'email.html')
writeFileSync(outFile, html, 'utf8')
console.log(`Email HTML written to: ${outFile}`)


