import { colors } from '@/theme/colors';

/**
 * Everything a client-facing page may contain. Costs, labor and profit are not
 * part of this type, so they cannot end up in a PDF by mistake.
 */
export interface CatalogPage {
  isRTL: boolean;
  language: string;
  fontFaces: string;
  title: string;
  contact: string[];
  items: {
    name: string;
    description: string | null;
    /** Already formatted, or `null` to leave the price out. */
    price: string | null;
    photosBase64: string[];
  }[];
}

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? '',
  );

const paragraph = (text: string) => escapeHtml(text).replace(/\n/g, '<br>');

export function buildCatalogHtml(page: CatalogPage): string {
  const items = page.items.map(({ name, description, price, photosBase64 }) => {
    const [main, ...others] = photosBase64.map(
      (data) => `<img src="data:image/jpeg;base64,${data}" alt="">`,
    );
    return `<section>
${main ? `<div class="main">${main}</div>` : ''}
${others.length ? `<div class="others">${others.slice(0, 3).join('')}</div>` : ''}
<h2>${escapeHtml(name)}</h2>
${description ? `<p>${paragraph(description)}</p>` : ''}
${price ? `<p class="price">${escapeHtml(price)}</p>` : ''}
</section>`;
  });
  return `<!DOCTYPE html>
<html lang="${page.language}" dir="${page.isRTL ? 'rtl' : 'ltr'}">
<head><meta charset="utf-8"><title>${escapeHtml(page.title)}</title><style>
${page.fontFaces}
@page { size: A4; margin: 0 }
* { box-sizing: border-box; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact }
body { font: 15px/1.7 Body, sans-serif; color: ${colors.brown}; background: ${colors.white} }
header { background: ${colors.burgundy}; color: ${colors.cream}; padding: 14px }
header > div { border: 1.5px dashed ${colors.dustyRose}; border-radius: 10px; padding: 26px; text-align: center }
h1 { font: 600 34px/1.4 Title, serif }
section { padding: 30px 48px 0; text-align: center; page-break-inside: avoid; break-inside: avoid }
section + section { page-break-before: always; break-before: page; padding-top: 48px }
.main img { max-width: 100%; max-height: 470px; border-radius: 16px }
.others { margin-top: 12px }
.others img { height: 110px; border-radius: 10px; margin: 0 5px }
h2 { font: 600 26px/1.5 Title, serif; color: ${colors.burgundy}; margin-top: 16px }
.price { display: inline-block; margin-top: 12px; padding: 6px 24px; border-radius: 99px; background: ${colors.beige}; color: ${colors.burgundy}; font-size: 20px }
</style></head>
<body><header><div><h1>${escapeHtml(page.title)}</h1>
${page.contact.map((line) => `<p><bdi>${escapeHtml(line)}</bdi></p>`).join('')}</div></header>
${items.join('\n')}
</body></html>`;
}
