import { useTranslation } from 'react-i18next';

import { useApp } from '@/components/AppProvider';
import type { CreationSummary } from '@/features/creations/types';
import { useFormat } from '@/hooks/useFormat';
import { useLanguage } from '@/hooks/useLanguage';
import { pdfFontFaces } from '@/storage/fonts';
import { createPdf, shareFile, shareText } from '@/storage/sharing';

import { buildCatalogHtml } from './catalogHtml';

/** What a client may see of a piece. Costs and profit are never read here. */
type PublicPiece = Pick<CreationSummary, 'name' | 'description' | 'priceMinor'> & {
  photos: string[];
};

export function useSharing() {
  const { t } = useTranslation();
  const { language, isRTL } = useLanguage();
  const { money } = useFormat();
  const { services, profile } = useApp();

  return {
    async sharePdf(pieces: PublicPiece[], withPrices: boolean): Promise<void> {
      const items = [];
      for (const { name, description, priceMinor, photos } of pieces) {
        const photosBase64: string[] = [];
        for (const photo of photos.slice(0, 4)) {
          photosBase64.push(await services.photos.asBase64(photo));
        }
        items.push({
          name,
          description,
          price: withPrices && priceMinor !== null ? money(priceMinor) : null,
          photosBase64,
        });
      }
      const html = buildCatalogHtml({
        isRTL,
        language,
        fontFaces: await pdfFontFaces(isRTL),
        title: profile.businessName || t('creations.title'),
        contact: [profile.businessPhone, profile.businessAddress].filter(Boolean),
        items,
      });
      const fileName = 'catalogue.pdf';
      await shareFile(await createPdf(html, fileName), 'application/pdf', fileName);
    },

    sharePhoto: (photo: string) =>
      shareFile(services.photos.uri(photo), 'image/jpeg', 'photo.jpg'),

    shareDescription: ({ name, description, priceMinor }: Omit<PublicPiece, 'photos'>) =>
      shareText(
        [name, description, priceMinor === null ? null : money(priceMinor)]
          .filter(Boolean)
          .join('\n'),
      ),
  };
}
