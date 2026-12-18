const ASSET_MODULES = import.meta.glob('../assets/**/*.{png,jpg,jpeg,webp}', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

export const ALL_PRELOAD_IMAGE_URLS: string[] = [
  ...Object.values(ASSET_MODULES),
  '/assets/aistudio/alex_fail_bc6ea061.jpeg',
];

// Keep strong references to every preloaded Image so browser caches never evict decoded bitmaps.
const RETAINED_IMAGES = new Map<string, HTMLImageElement>();

export function preloadImageUrl(url: string): Promise<void> {
  if (!url) return Promise.resolve();
  const cached = RETAINED_IMAGES.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = 'sync';
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      RETAINED_IMAGES.set(url, img);
      resolve();
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(finish).catch(finish);
      } else {
        finish();
      }
    };
    img.onerror = finish;
    img.src = url;
  });
}

export interface PreloadProgress {
  loaded: number;
  total: number;
}

export async function preloadAllGameAssets(
  onProgress?: (progress: PreloadProgress) => void
): Promise<void> {
  const urls = ALL_PRELOAD_IMAGE_URLS;
  const total = urls.length + 1; // +1 for fonts.ready
  let loaded = 0;

  const tick = () => {
    loaded += 1;
    onProgress?.({ loaded: Math.min(loaded, total), total });
  };

  onProgress?.({ loaded: 0, total });

  const imagePromises = urls.map((url) => preloadImageUrl(url).then(tick));

  const fontPromise =
    typeof document !== 'undefined' && document.fonts?.ready
      ? document.fonts.ready.then(tick).catch(tick)
      : Promise.resolve().then(tick);

  // Safety timeout guarantees startup never stalls if a browser stalls decoding
  const timeoutPromise = new Promise<void>((resolve) => {
    window.setTimeout(resolve, 30000);
  });

  await Promise.race([Promise.all([...imagePromises, fontPromise]), timeoutPromise]);
  onProgress?.({ loaded: total, total });
}
