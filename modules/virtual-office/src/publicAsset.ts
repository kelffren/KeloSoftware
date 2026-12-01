/** Pixel art lives next to the page, so GitHub Pages project URLs and local previews both resolve. */
export function publicAsset(path: string) {
  const env = import.meta.env;
  const base = (env && env.BASE_URL) || './';
  return `${base}${path.replace(/^\//, '')}`;
}
