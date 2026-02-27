import sharp from 'sharp';

/**
 * Processes an image using sharp:
 * - Resizes the longest edge to ≤ 1568px while maintaining aspect ratio
 * - Converts to WebP format with quality 85
 * - Returns the raw buffer
 * 
 * @param imagePath - Path to the input image file
 * @returns Promise<Buffer> - The processed image buffer
 */
export async function processImage(imagePath: string): Promise<Buffer> {
  const maxSize = 5 * 1024 * 1024; // 5MB limit for Claude API
  const qualities = [85, 80, 75];

  for (const quality of qualities) {
    const buffer = await sharp(imagePath)
      .resize({
        width: 1568,
        height: 1568,
        fit: 'inside',
        withoutEnlargement: true
      })
      .webp({ quality })
      .toBuffer();

    if (buffer.length <= maxSize) {
      return buffer;
    }
  }

  throw new Error('Image too large even after compression');
}
