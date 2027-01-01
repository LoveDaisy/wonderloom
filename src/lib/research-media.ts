import { media, type MediaId, type ResearchMedium } from '../data/media';
import { getCatalogue } from './content';

// Figures and sharing use the same catalogue-bound original, including attribution.
export async function researchMedium(id: MediaId) {
  const item = media[id] as ResearchMedium;
  const matches = 'articleId' in item ? (await getCatalogue()).authorArticlesById.get(item.articleId)?.data.resources.filter(resource => resource.sourcePath.endsWith('/' + item.asset)) : undefined;
  if ('articleId' in item && matches?.length !== 1) throw new Error(`Missing or ambiguous generated figure: ${id}`);
  const generated = matches?.[0];
  return { item, generated, original: 'image' in item ? item.image.src : generated!.original };
}

export type ShareImage = { src: string; width: number; height: number; alt: string };
export async function shareImage(id: MediaId): Promise<ShareImage> {
  const { item, generated, original } = await researchMedium(id);
  return { src: original, width: 'image' in item ? item.image.width : generated!.width, height: 'image' in item ? item.image.height : generated!.height, alt: item.alt };
}
