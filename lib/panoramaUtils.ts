/**
 * Panorama utility functions for mathematical calculations
 */

export interface Point {
  x: number;
  y: number;
}

export interface Orientation {
  alpha: number; // Compass direction (0-360)
  beta: number;  // Front-back tilt (-180 to 180)
  gamma: number; // Left-right tilt (-90 to 90)
}

/**
 * Calculate the angle difference between two orientations
 */
export function calculateAngleDifference(
  orientation1: Orientation,
  orientation2: Orientation
): number {
  const alphaDiff = Math.abs(orientation1.alpha - orientation2.alpha);
  const normalizedAlphaDiff = Math.min(alphaDiff, 360 - alphaDiff);
  
  // Combine alpha and gamma for horizontal rotation
  const gammaDiff = Math.abs(orientation1.gamma - orientation2.gamma);
  
  return Math.sqrt(normalizedAlphaDiff * normalizedAlphaDiff + gammaDiff * gammaDiff);
}

/**
 * Check if orientations are aligned within threshold
 */
export function areOrientationsAligned(
  orientation1: Orientation,
  orientation2: Orientation,
  threshold: number = 30
): boolean {
  return calculateAngleDifference(orientation1, orientation2) < threshold;
}

/**
 * Convert ImageBitmap to base64
 */
export async function imageBitmapToBase64(
  imageBitmap: ImageBitmap,
  quality: number = 0.92
): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = imageBitmap.width;
  canvas.height = imageBitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');
  
  ctx.drawImage(imageBitmap, 0, 0);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Convert base64 to ImageBitmap
 */
export async function base64ToImageBitmap(base64: string): Promise<ImageBitmap> {
  const img = new Image();
  return new Promise((resolve, reject) => {
    img.onload = () => {
      createImageBitmap(img).then(resolve).catch(reject);
    };
    img.onerror = reject;
    img.src = base64;
  });
}

/**
 * Convert ImageBitmap to Blob
 */
export async function imageBitmapToBlob(
  imageBitmap: ImageBitmap,
  type: string = 'image/jpeg',
  quality: number = 0.92
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = imageBitmap.width;
  canvas.height = imageBitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');
  
  ctx.drawImage(imageBitmap, 0, 0);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to convert to blob'));
    }, type, quality);
  });
}

/**
 * Calculate guide dot position based on orientation
 */
export function calculateGuidePosition(
  orientation: Orientation,
  containerWidth: number,
  containerHeight: number,
  centerRadius: number = 100
): Point {
  // Normalize alpha to 0-360
  const normalizedAlpha = ((orientation.alpha % 360) + 360) % 360;
  
  // Convert alpha to radians (0° = right, 90° = bottom)
  const angle = (normalizedAlpha * Math.PI) / 180;
  
  // Use gamma for vertical offset (tilt compensation)
  const verticalOffset = (orientation.gamma / 90) * (containerHeight / 4);
  
  // Calculate position on circle
  const radius = Math.min(containerWidth, containerHeight) / 2 - centerRadius - 50;
  const x = containerWidth / 2 + Math.cos(angle) * radius;
  const y = containerHeight / 2 + Math.sin(angle) * radius + verticalOffset;
  
  return { x, y };
}

/**
 * Smooth orientation data using exponential moving average
 */
export class OrientationSmoother {
  private smoothed: Orientation;
  private alpha: number;

  constructor(initial: Orientation, smoothingFactor: number = 0.3) {
    this.smoothed = { ...initial };
    this.alpha = smoothingFactor;
  }

  update(orientation: Orientation): Orientation {
    // Handle alpha wrap-around (0/360 boundary)
    let alphaDiff = orientation.alpha - this.smoothed.alpha;
    if (alphaDiff > 180) alphaDiff -= 360;
    if (alphaDiff < -180) alphaDiff += 360;
    
    this.smoothed.alpha = ((this.smoothed.alpha + alphaDiff * this.alpha) % 360 + 360) % 360;
    this.smoothed.beta = this.smoothed.beta * (1 - this.alpha) + orientation.beta * this.alpha;
    this.smoothed.gamma = this.smoothed.gamma * (1 - this.alpha) + orientation.gamma * this.alpha;
    
    return { ...this.smoothed };
  }

  reset(orientation: Orientation): void {
    this.smoothed = { ...orientation };
  }
}

