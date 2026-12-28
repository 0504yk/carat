/**
 * Normalizes single legacy imageUrl and multi-image imageUrls into a single ordered,
 * de-duplicated list of non-empty image URLs.
 */
export function getImageList(imageUrl?: string, imageUrls?: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  if (Array.isArray(imageUrls)) {
    for (const raw of imageUrls) {
      const trimmed = typeof raw === 'string' ? raw.trim() : '';
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        result.push(trimmed);
      }
    }
  }

  const primary = typeof imageUrl === 'string' ? imageUrl.trim() : '';
  if (primary && !seen.has(primary)) {
    result.unshift(primary);
  }

  return result;
}
