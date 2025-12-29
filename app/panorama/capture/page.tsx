'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import CameraFeed, { captureFrameFromVideo, type CameraFeedRef } from '@/components/CameraFeed';
import PanoramaGuides from '@/components/PanoramaGuides';
import Stitcher from '@/components/Stitcher';
import { usePanoramaStore } from '@/lib/store';
import { imageBitmapToBase64 } from '@/lib/panoramaUtils';
import { OrientationSmoother } from '@/lib/panoramaUtils';

const TARGET_IMAGES = 12;
const MIN_OVERLAP_ANGLE = 30;
const MAX_OVERLAP_ANGLE = 45;

export default function CapturePage() {
  const router = useRouter();
  const cameraFeedRef = useRef<CameraFeedRef>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [isReady, setIsReady] = useState(false);
  const [processingImages, setProcessingImages] = useState<ImageBitmap[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const smootherRef = useRef<OrientationSmoother | null>(null);
  const isCapturingRef = useRef(false);

  const {
    isCapturing,
    capturedImages,
    startCapture,
    stopCapture,
    addImage,
    clearImages,
    setOrientation,
    setCameraFacingMode,
    cameraFacingMode,
    error,
    setError,
  } = usePanoramaStore();

  // Update container size on mount and resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setContainerSize({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Device orientation tracking
  useEffect(() => {
    if (!isCapturing) return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.alpha !== null && event.beta !== null && event.gamma !== null) {
        const orientation = {
          alpha: event.alpha,
          beta: event.beta,
          gamma: event.gamma,
        };

        if (!smootherRef.current) {
          smootherRef.current = new OrientationSmoother(orientation);
        }

        const smoothed = smootherRef.current.update(orientation);
        setOrientation(smoothed);
      }
    };

    // Request permission for iOS 13+
    if (typeof DeviceOrientationEvent !== 'undefined' && (DeviceOrientationEvent as any).requestPermission) {
      (DeviceOrientationEvent as any)
        .requestPermission()
        .then((response: string) => {
          if (response === 'granted') {
            window.addEventListener('deviceorientation', handleOrientation as EventListener);
            setIsReady(true);
          } else {
            setError('Device orientation permission denied');
          }
        })
        .catch((err: Error) => {
          console.error('Error requesting orientation permission:', err);
          setError('Failed to access device orientation');
        });
    } else {
      window.addEventListener('deviceorientation', handleOrientation as EventListener);
      setIsReady(true);
    }

    return () => {
      window.removeEventListener('deviceorientation', handleOrientation as EventListener);
    };
  }, [isCapturing, setOrientation, setError]);

  // Auto-capture logic when aligned
  const handleAlignment = async () => {
    if (!isCapturing || !cameraFeedRef.current) return;
    if (capturedImages.length >= TARGET_IMAGES) return;
    if (isCapturingRef.current) return; // Prevent concurrent captures

    try {
      isCapturingRef.current = true;
      const imageBitmap = await cameraFeedRef.current.captureFrame();
      if (!imageBitmap) {
        throw new Error('Failed to capture frame');
      }

      const base64 = await imageBitmapToBase64(imageBitmap, 0.9);
      const currentOrientation = usePanoramaStore.getState().currentOrientation;

      addImage({
        id: `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        imageData: base64,
        timestamp: Date.now(),
        orientation: currentOrientation || undefined,
      });

      // Convert to ImageBitmap for stitching
      const img = new Image();
      img.src = base64;
      await new Promise((resolve) => {
        img.onload = resolve;
      });
      const bitmap = await createImageBitmap(img);
      setProcessingImages((prev) => [...prev, bitmap]);
      
      // Add small delay before allowing next capture
      await new Promise((resolve) => setTimeout(resolve, 500));
    } catch (err) {
      console.error('Error capturing image:', err);
      setError(err instanceof Error ? err.message : 'Failed to capture image');
    } finally {
      isCapturingRef.current = false;
    }
  };

  const handleStartCapture = async () => {
    clearImages();
    setProcessingImages([]);
    setError(null);
    isCapturingRef.current = false;
    startCapture();
    
    // Auto-capture first image after a short delay
    setTimeout(async () => {
      if (cameraFeedRef.current && capturedImages.length === 0) {
        try {
          isCapturingRef.current = true;
          const imageBitmap = await cameraFeedRef.current.captureFrame();
          if (imageBitmap) {
            const base64 = await imageBitmapToBase64(imageBitmap, 0.9);
            const currentOrientation = usePanoramaStore.getState().currentOrientation;
            
            addImage({
              id: `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              imageData: base64,
              timestamp: Date.now(),
              orientation: currentOrientation || undefined,
            });
            
            const img = new Image();
            img.src = base64;
            await new Promise((resolve) => {
              img.onload = resolve;
            });
            const bitmap = await createImageBitmap(img);
            setProcessingImages((prev) => [...prev, bitmap]);
          }
        } catch (err) {
          console.error('Error capturing first image:', err);
        } finally {
          isCapturingRef.current = false;
        }
      }
    }, 1000);
  };

  const handleStopCapture = () => {
    stopCapture();
  };

  const handleFinishCapture = async () => {
    if (capturedImages.length < 2) {
      setError('Please capture at least 2 images');
      return;
    }

    stopCapture();
    
    // Ensure all captured images are converted to ImageBitmaps for stitching
    try {
      const bitmaps = await Promise.all(
        capturedImages.map(async (img) => {
          // Check if already in processingImages (avoid duplicates)
          const imgElement = new Image();
          imgElement.src = img.imageData as string;
          await new Promise((resolve, reject) => {
            imgElement.onload = resolve;
            imgElement.onerror = reject;
          });
          return createImageBitmap(imgElement);
        })
      );
      
      setProcessingImages(bitmaps);
    } catch (err) {
      console.error('Error loading images for stitching:', err);
      setError('Failed to prepare images for stitching');
    }
    // Navigation to viewer will happen after stitching completes
  };

  const handleStitchingComplete = (panorama: string) => {
    router.push('/panorama/viewer');
  };

  const handleStitchingError = (error: Error) => {
    setError(`Stitching failed: ${error.message}`);
  };

  const toggleCamera = () => {
    setCameraFacingMode(cameraFacingMode === 'user' ? 'environment' : 'user');
  };

  // Note: Images are now loaded when finish is clicked, not automatically

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">
      {/* Header */}
      <header className="bg-gray-800 p-4 flex items-center justify-between">
        <button
          onClick={() => router.push('/')}
          className="px-4 py-2 text-gray-300 hover:text-white"
        >
          ← Back
        </button>
        <h1 className="text-xl font-semibold">Panorama Capture</h1>
        <button
          onClick={toggleCamera}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg"
        >
          {cameraFacingMode === 'user' ? '📷' : '📸'}
        </button>
      </header>

      {/* Camera View */}
      <div
        ref={containerRef}
        className="flex-1 relative overflow-hidden"
        style={{ minHeight: '60vh' }}
      >
        <CameraFeed
          ref={cameraFeedRef}
          className="absolute inset-0 w-full h-full"
          onFrameCapture={() => {}}
        />
        
        {isCapturing && containerSize.width > 0 && (
          <PanoramaGuides
            containerWidth={containerSize.width}
            containerHeight={containerSize.height}
            onAlignment={handleAlignment}
            targetImages={TARGET_IMAGES}
            capturedCount={capturedImages.length}
          />
        )}

        {/* Overlay instructions */}
        {!isCapturing && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10">
            <div className="text-center p-8 bg-gray-900/90 rounded-lg max-w-md mx-4">
              <h2 className="text-2xl font-bold mb-4">Ready to Capture</h2>
              <p className="text-gray-300 mb-6">
                Rotate your device slowly in a circle. The app will automatically capture {TARGET_IMAGES} images
                with proper overlap.
              </p>
              <button
                onClick={handleStartCapture}
                className="px-8 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg text-lg font-semibold"
              >
                Start Capture
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="bg-gray-800 p-4">
        {error && (
          <div className="mb-4 p-3 bg-red-900/50 border border-red-700 rounded-lg text-red-200">
            {error}
          </div>
        )}

        {/* Progress */}
        <div className="mb-4">
          <div className="flex justify-between text-sm mb-2">
            <span>Progress</span>
            <span>
              {capturedImages.length} / {TARGET_IMAGES}
            </span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-3">
            <div
              className="bg-blue-600 h-3 rounded-full transition-all duration-300"
              style={{ width: `${(capturedImages.length / TARGET_IMAGES) * 100}%` }}
            />
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-4">
          {isCapturing ? (
            <>
              <button
                onClick={handleStopCapture}
                className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 rounded-lg font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleFinishCapture}
                disabled={capturedImages.length < 2}
                className="flex-1 px-4 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg font-semibold"
              >
                Finish ({capturedImages.length})
              </button>
            </>
          ) : (
            <button
              onClick={handleStartCapture}
              className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold"
            >
              Start Capture
            </button>
          )}
        </div>
      </div>

      {/* Stitching */}
      {!isCapturing && processingImages.length >= 2 && (
        <Stitcher
          images={processingImages}
          onComplete={handleStitchingComplete}
          onError={handleStitchingError}
        />
      )}
    </div>
  );
}

