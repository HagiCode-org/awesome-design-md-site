import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vite-plus/test'

const layoutPath = resolve(process.cwd(), 'src/layouts/BaseLayout.astro')
const stylesheetPath = resolve(process.cwd(), 'public/global.css')
const footerPath = resolve(process.cwd(), 'node_modules/@hagicode/hagilight-core/Footer.astro')

function contrastRatio(foreground: string, background: string): number {
  const luminance = (color: string) => {
    const channels = color
      .slice(1)
      .match(/.{2}/gu)
      ?.map((channel) => Number.parseInt(channel, 16) / 255)
    if (!channels || channels.length !== 3) {
      throw new Error(`Expected a six-digit hex color, received ${color}`)
    }

    const [red, green, blue] = channels.map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4))
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue
  }

  const first = luminance(foreground)
  const second = luminance(background)
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
}

function cssColor(block: string, variable: string): string {
  const color = block.match(new RegExp(`${variable}:\\s*(#[\\da-f]{6})`, 'i'))?.[1]
  if (!color) {
    throw new Error(`Expected ${variable} to be a six-digit hex color`)
  }
  return color
}

describe('BaseLayout promoto integration', () => {
  it('uses the shared gallery icon without a site-specific feed link', async () => {
    const source = await readFile(layoutPath, 'utf8')

    expect(source).toContain("import { resolveFaviconHeadEntry } from '@hagicode/hagilight-core/favicon';")
    expect(source).toContain("import sharedFaviconUrl from '@hagicode/hagilight-core/favicon.ico';")
    expect(source).not.toContain('cdn.jsdelivr.net')
    expect(source).not.toContain('application/rss+xml')
    expect(source).not.toContain('rssLink')
    expect(source).not.toContain('href="/favicon.ico"')
  })

  it('mounts the hagilight banner between main content and the footer', async () => {
    const source = await readFile(layoutPath, 'utf8')

    expect(source).toContain("import PromotoBanner from '@hagicode/hagilight-core/PromotoBanner';")
    expect(source.indexOf('<main')).toBeLessThan(source.indexOf('<PromotoBanner locale={lang}'))
    expect(source.indexOf('<PromotoBanner locale={lang}')).toBeLessThan(source.indexOf('<Footer'))
    expect(source).not.toMatch(/PromoteCard|promote-loader|getPromotionCopy|data-promote-card/u)
  })

  it('identifies the site to the shared footer and banner so it is not listed as its own related site', async () => {
    const source = await readFile(layoutPath, 'utf8')

    expect(source).toContain("const hagilightSiteId = 'awesome-design-gallery';")
    expect(source).toContain('<Footer consent locale={lang} links={{ siteId: hagilightSiteId }} />')
    expect(source).toContain('<PromotoBanner locale={lang} siteId={hagilightSiteId} />')
  })

  it('scopes readable dark and light banner colors and visible focus outlines', async () => {
    const stylesheet = await readFile(stylesheetPath, 'utf8')
    const darkTokens = stylesheet.match(/\.hagilight-promoto\s*\{([^}]*)\}/su)?.[1]
    const lightTokens = stylesheet.match(/\[data-theme='light'\]\s+\.hagilight-promoto\s*\{([^}]*)\}/su)?.[1]

    expect(darkTokens).toBeDefined()
    expect(lightTokens).toBeDefined()
    if (!darkTokens || !lightTokens) {
      throw new Error('Expected scoped hagilight theme tokens for dark and light themes')
    }

    expect(contrastRatio('#ffffff', cssColor(darkTokens, '--sl-color-accent'))).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio('#ffffff', cssColor(darkTokens, '--sl-color-accent-high'))).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio('#faff69', cssColor(darkTokens, '--sl-color-bg'))).toBeGreaterThanOrEqual(3)
    expect(contrastRatio('#faff69', cssColor(darkTokens, '--sl-color-accent-high'))).toBeGreaterThanOrEqual(3)
    expect(contrastRatio('#ffffff', cssColor(lightTokens, '--sl-color-accent'))).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio('#ffffff', cssColor(lightTokens, '--sl-color-accent-high'))).toBeGreaterThanOrEqual(4.5)
    // The banner's muted copy (description, counter, control icons) reads --sl-color-gray-2.
    expect(contrastRatio(cssColor(darkTokens, '--sl-color-gray-2'), cssColor(darkTokens, '--sl-color-bg'))).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(cssColor(lightTokens, '--sl-color-gray-2'), cssColor(lightTokens, '--sl-color-bg'))).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio('#166534', '#ffffff')).toBeGreaterThanOrEqual(3)
    expect(contrastRatio('#ffffff', cssColor(lightTokens, '--sl-color-accent-high'))).toBeGreaterThanOrEqual(3)
    expect(stylesheet).toContain('outline-color: #faff69;')
    expect(stylesheet).toContain('outline-color: #166534;')
  })

  it('keeps the shared footer keyboard-visible and single-column at narrow widths', async () => {
    const footer = await readFile(footerPath, 'utf8')

    expect(footer).toContain('aria-labelledby={`hagilight-col-${column.id}`}')
    expect(footer).toContain('.hagilight-footer a:focus-visible')
    expect(footer).toContain('@container hagilight-cols (max-width: 19rem)')
    expect(footer).toContain('.hagilight-cols { grid-template-columns: minmax(0, 1fr); }')
  })
})
