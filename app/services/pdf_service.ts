import app from '@adonisjs/core/services/app'
import { Edge } from 'edge.js'
import { chromium } from 'playwright'

type Options = {
  displayHeaderFooter?: boolean
  footerTemplate?: string
  format?: string
  headerTemplate?: string
  height?: string | number
  landscape?: boolean
  margin?: {
    top?: string | number
    right?: string | number
    bottom?: string | number
    left?: string | number
  }
  outline?: boolean
  pageRanges?: string
  path?: string
  preferCSSPageSize?: boolean
  printBackground?: boolean
  scale?: number
  tagged?: boolean
  width?: string | number
}

export class PdfService {
  private static renderer: Edge | null = null

  static async render(templatePath: string, state: Record<string, any>, options?: Options) {
    const html = await this.getRenderer().render(templatePath, state)
    const browser = await chromium.launch()

    try {
      const page = await browser.newPage()
      await page.setContent(html, { waitUntil: 'load' })

      return await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '12mm',
          right: '12mm',
          bottom: '12mm',
          left: '12mm',
        },
        ...options,
      })
    } finally {
      await browser.close()
    }
  }

  private static getRenderer() {
    if (!this.renderer) {
      this.renderer = Edge.create()
      this.renderer.mount(app.makePath('resources/views'))
    }

    return this.renderer
  }
}

export default PdfService
