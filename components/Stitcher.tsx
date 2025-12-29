'use client';

import { useEffect, useState } from 'react';
import { stitchPanorama } from '@/lib/opencv';
import { imageBitmapToBase64 } from '@/lib/panoramaUtils';
import { usePanoramaStore } from '@/lib/store';
import { savePanorama } from '@/lib/db';

interface StitcherProps {
  images: ImageBitmap[];
  onComplete?: (panorama: string) => void;
  onError?: (error: Error) => void;
}

export default function Stitcher({
  images,
  onComplete,
  onError,
}: StitcherProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const setStitchedPanorama = usePanoramaStore((state) => state.setStitchedPanorama);
  const setProgressState = usePanoramaStore((state) => state.setProgress);
  const setError = usePanoramaStore((state) => state.setError);

  useEffect(() => {
    if (images.length < 2) return;

    let cancelled = false;

    async function processStitching() {
      try {
        setIsProcessing(true);
        setProgress(0);
        setError(null);

        // Simulate progress updates
        const progressInterval = setInterval(() => {
          if (cancelled) {
            clearInterval(progressInterval);
            return;
          }
          setProgress((prev) => Math.min(prev + 5, 90));
          setProgressState(Math.min(progress + 5, 90));
        }, 200);

        // Perform actual stitching
        const stitchedImage = await stitchPanorama(images);

        if (cancelled) {
          stitchedImage.close();
          return;
        }

        clearInterval(progressInterval);

        // Convert to base64
        const base64 = await imageBitmapToBase64(stitchedImage, 0.95);
        
        setProgress(100);
        setProgressState(100);
        setStitchedPanorama(base64);

        // Save to IndexedDB
        try {
          await savePanorama(base64, images.length);
        } catch (dbError) {
          console.error('Error saving to IndexedDB:', dbError);
        }

        if (onComplete) {
          onComplete(base64);
        }

        stitchedImage.close();
      } catch (error) {
        if (cancelled) return;

        const err = error instanceof Error ? error : new Error('Stitching failed');
        console.error('Stitching error:', err);
        setError(err.message);
        if (onError) {
          onError(err);
        }
      } finally {
        if (!cancelled) {
          setIsProcessing(false);
        }
      }
    }

    processStitching();

    return () => {
      cancelled = true;
    };
  }, [images, onComplete, onError, setStitchedPanorama, setProgressState, setError]);

  if (!isProcessing) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-8 max-w-md w-full mx-4">
        <h3 className="text-xl font-semibold mb-4">Stitching Panorama...</h3>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4 mb-4">
          <div
            className="bg-blue-600 h-4 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
          {progress}% complete
        </p>
      </div>
    </div>
  );
}

