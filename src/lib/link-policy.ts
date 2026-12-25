import { classifyLink, getLinkRel } from '@hagicode/hagilight-core/links'

/** `rel` for a link that opens a new tab, using hagilight's first-party policy. A missing destination is third-party. */
export function getExternalLinkRel(href: string | null | undefined): 'noopener' | 'noopener noreferrer' {
  return getLinkRel(classifyLink(href ?? ''))
}
