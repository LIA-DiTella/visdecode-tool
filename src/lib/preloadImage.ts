const cache = new Map<string, Promise<HTMLImageElement>>();

export function preloadImage(url: string) {
    if (cache.has(url)) return cache.get(url)!;

    const img: HTMLImageElement = new Image();
    img.decoding = 'async';
    img.loading = 'eager';
    img.src = url;

    const p = ('decode' in img)
        ? img.decode().catch(() => { }).then(() => img) // Safari may reject; ignore
        : new Promise<HTMLImageElement>(res => { (img as HTMLImageElement).onload = () => res(img); });

    cache.set(url, p);
    return p;
}

export function preloadAll(urls: string[]) {
    const uniq = Array.from(new Set(urls.filter(Boolean)));
    uniq.forEach(preloadImage);
}