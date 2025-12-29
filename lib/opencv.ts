/**
 * OpenCV.js wrapper and stitching utilities
 * This module handles loading OpenCV.js and provides panorama stitching functions
 */

declare global {
  interface Window {
    cv: any;
  }
}

let cvReady = false;
let cvLoading = false;

/**
 * Load OpenCV.js from CDN
 */
export async function loadOpenCV(): Promise<void> {
  if (cvReady && window.cv) {
    return;
  }

  if (cvLoading) {
    // Wait for existing load to complete
    while (cvLoading) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return;
  }

  cvLoading = true;

  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('OpenCV can only be loaded in browser environment'));
      return;
    }

    // Check if already loaded
    if (window.cv && window.cv.imread) {
      cvReady = true;
      cvLoading = false;
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://docs.opencv.org/4.x/opencv.js';
    script.async = true;
    script.onload = () => {
      window.cv['onRuntimeInitialized'] = () => {
        cvReady = true;
        cvLoading = false;
        resolve();
      };
    };
    script.onerror = () => {
      cvLoading = false;
      reject(new Error('Failed to load OpenCV.js'));
    };
    document.head.appendChild(script);
  });
}

/**
 * Convert ImageBitmap to OpenCV Mat
 */
export function imageBitmapToMat(imageBitmap: ImageBitmap): any {
  if (!window.cv || !cvReady) {
    throw new Error('OpenCV is not loaded');
  }

  const canvas = document.createElement('canvas');
  canvas.width = imageBitmap.width;
  canvas.height = imageBitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');

  ctx.drawImage(imageBitmap, 0, 0);
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  
  return window.cv.matFromImageData(imgData);
}

/**
 * Convert OpenCV Mat to ImageBitmap
 */
export async function matToImageBitmap(mat: any): Promise<ImageBitmap> {
  if (!window.cv || !cvReady) {
    throw new Error('OpenCV is not loaded');
  }

  const canvas = document.createElement('canvas');
  canvas.width = mat.cols;
  canvas.height = mat.rows;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');

  const imgData = new ImageData(
    new Uint8ClampedArray(mat.data),
    mat.cols,
    mat.rows
  );
  ctx.putImageData(imgData, 0, 0);

  return createImageBitmap(canvas);
}

/**
 * Detect features and compute descriptors (simplified SIFT/ORB)
 */
export function detectFeatures(mat: any): { keypoints: any; descriptors: any } {
  if (!window.cv || !cvReady) {
    throw new Error('OpenCV is not loaded');
  }

  const gray = new window.cv.Mat();
  window.cv.cvtColor(mat, gray, window.cv.COLOR_RGBA2GRAY);

  // Use ORB detector (SIFT requires extra modules)
  const orb = new window.cv.ORB(5000);
  const keypoints = new window.cv.KeyPointVector();
  const descriptors = new window.cv.Mat();

  orb.detectAndCompute(gray, new window.cv.Mat(), keypoints, descriptors);

  gray.delete();

  return { keypoints, descriptors };
}

/**
 * Match features between two images
 */
export function matchFeatures(
  desc1: any,
  desc2: any,
  maxDistance: number = 50
): any[] {
  if (!window.cv || !cvReady) {
    throw new Error('OpenCV is not loaded');
  }

  const matcher = new window.cv.BFMatcher(window.cv.NORM_HAMMING, true);
  const matches = new window.cv.DMatchVectorVector();

  matcher.match(desc1, desc2, matches);

  const goodMatches: any[] = [];
  const matchesSize = matches.size();

  for (let i = 0; i < matchesSize; i++) {
    const match = matches.get(i);
    if (match.distance < maxDistance) {
      goodMatches.push(match);
    }
  }

  matches.delete();
  matcher.delete();

  return goodMatches;
}

/**
 * Compute homography matrix from matched points
 */
export function computeHomography(
  keypoints1: any,
  keypoints2: any,
  matches: any[]
): any {
  if (!window.cv || !cvReady) {
    throw new Error('OpenCV is not loaded');
  }

  if (matches.length < 4) {
    throw new Error('Not enough matches to compute homography');
  }

  const srcPoints = new window.cv.Mat(matches.length, 1, window.cv.CV_32FC2);
  const dstPoints = new window.cv.Mat(matches.length, 1, window.cv.CV_32FC2);

  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    const pt1 = keypoints1.get(match.queryIdx);
    const pt2 = keypoints2.get(match.trainIdx);

    srcPoints.data32F[i * 2] = pt1.pt.x;
    srcPoints.data32F[i * 2 + 1] = pt1.pt.y;
    dstPoints.data32F[i * 2] = pt2.pt.x;
    dstPoints.data32F[i * 2 + 1] = pt2.pt.y;
  }

  const homography = window.cv.findHomography(
    srcPoints,
    dstPoints,
    window.cv.RANSAC,
    5.0
  );

  srcPoints.delete();
  dstPoints.delete();

  return homography;
}

/**
 * Stitch two images together (simplified version)
 * For production, this would use more sophisticated blending
 */
export function stitchImages(mat1: any, mat2: any, homography: any): any {
  if (!window.cv || !cvReady) {
    throw new Error('OpenCV is not loaded');
  }

  const warped = new window.cv.Mat();
  const size = new window.cv.Size(mat1.cols + mat2.cols, mat1.rows);

  window.cv.warpPerspective(
    mat2,
    warped,
    homography,
    size,
    window.cv.INTER_LINEAR,
    window.cv.BORDER_TRANSPARENT
  );

  // Copy first image to result
  const result = new window.cv.Mat(size, window.cv.CV_8UC4);
  const roi1 = result.roi(new window.cv.Rect(0, 0, mat1.cols, mat1.rows));
  mat1.copyTo(roi1);

  // Blend warped image with result
  const mask = new window.cv.Mat();
  window.cv.cvtColor(warped, mask, window.cv.COLOR_RGBA2GRAY);
  const threshold = new window.cv.Mat();
  window.cv.threshold(mask, threshold, 1, 255, window.cv.THRESH_BINARY);

  warped.copyTo(result, threshold);

  roi1.delete();
  mask.delete();
  threshold.delete();
  warped.delete();

  return result;
}

/**
 * Stitch panorama from multiple images
 * This is a simplified version - production would use more sophisticated algorithms
 */
export async function stitchPanorama(images: ImageBitmap[]): Promise<ImageBitmap> {
  if (images.length < 2) {
    throw new Error('Need at least 2 images to stitch');
  }

  await loadOpenCV();

  let resultMat = imageBitmapToMat(images[0]);

  for (let i = 1; i < images.length; i++) {
    const nextMat = imageBitmapToMat(images[i]);
    
    try {
      // Detect features
      const { keypoints: kp1, descriptors: desc1 } = detectFeatures(resultMat);
      const { keypoints: kp2, descriptors: desc2 } = detectFeatures(nextMat);

      // Match features
      const matches = matchFeatures(desc1, desc2);

      if (matches.length >= 4) {
        // Compute homography
        const homography = computeHomography(kp1, kp2, matches);

        // Stitch
        const stitched = stitchImages(resultMat, nextMat, homography);
        resultMat.delete();
        resultMat = stitched;

        homography.delete();
      }

      kp1.delete();
      kp2.delete();
      desc1.delete();
      desc2.delete();
      nextMat.delete();
    } catch (error) {
      console.error(`Error stitching image ${i}:`, error);
      nextMat.delete();
    }
  }

  const result = await matToImageBitmap(resultMat);
  resultMat.delete();

  return result;
}

