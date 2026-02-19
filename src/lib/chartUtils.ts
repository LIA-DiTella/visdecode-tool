/**
 * Utility functions for chart operations
 */

import { CHART_TYPES, CHART_DESCRIPTORS } from './constants';

/**
 * Generates a random chart title from predefined chart types and descriptors
 */
export function generateChartTitle(): string {
    const randomChartType = CHART_TYPES[Math.floor(Math.random() * CHART_TYPES.length)];
    const randomDescriptor = CHART_DESCRIPTORS[Math.floor(Math.random() * CHART_DESCRIPTORS.length)];
    return `${randomChartType} ${randomDescriptor}`;
}

/**
 * Waits for an image to be available at the given URL
 * @param url - The URL to check (relative path)
 * @param baseUrl - The base URL to prepend
 * @param retryDelay - Delay between retries in milliseconds
 * @returns Promise that resolves with the full image URL when available
 */
export async function waitForImage(
    url: string,
    baseUrl: string,
    retryDelay: number = 500
): Promise<string> {
    try {
        const res = await fetch(`${baseUrl}${url}`, { method: 'HEAD' });
        if (res.ok) {
            return `${baseUrl}${url}?t=${Date.now()}`;
        }
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        return waitForImage(url, baseUrl, retryDelay);
    } catch {
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        return waitForImage(url, baseUrl, retryDelay);
    }
}

/**
 * Converts a File object from a URL
 * @param url - The URL of the image
 * @param filename - Optional filename for the created File
 */
export async function urlToFile(url: string, filename: string = 'image.jpg'): Promise<File> {
    const response = await fetch(url);
    const blob = await response.blob();
    return new File([blob], filename, { type: blob.type });
}
