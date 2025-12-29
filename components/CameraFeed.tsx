'use client';

import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { usePanoramaStore } from '@/lib/store';

interface CameraFeedProps {
  onFrameCapture?: (imageBitmap: ImageBitmap) => void;
  className?: string;
}

export interface CameraFeedRef {
  captureFrame: () => Promise<ImageBitmap | null>;
  getVideoElement: () => HTMLVideoElement | null;
}

const CameraFeed = forwardRef<CameraFeedRef, CameraFeedProps>(
  ({ onFrameCapture, className = '' }, ref) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const cameraFacingMode = usePanoramaStore((state) => state.cameraFacingMode);

  useEffect(() => {
    let mounted = true;

    async function startCamera() {
      try {
        setIsLoading(true);
        setError(null);

        // Stop existing stream
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
        }

        const constraints: MediaStreamConstraints = {
          video: {
            facingMode: cameraFacingMode,
            width: { ideal: 1280, max: 1920 },
            height: { ideal: 720, max: 1080 },
          },
          audio: false,
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        
        if (!mounted) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setIsLoading(false);
      } catch (err) {
        if (!mounted) return;
        console.error('Error accessing camera:', err);
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to access camera. Please check permissions.'
        );
        setIsLoading(false);
        usePanoramaStore.getState().setError(err instanceof Error ? err.message : 'Camera access failed');
      }
    }

    startCamera();

    return () => {
      mounted = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [cameraFacingMode]);

  const captureFrame = async (): Promise<ImageBitmap | null> => {
    if (!videoRef.current || !streamRef.current) {
      return null;
    }

    try {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        throw new Error('Could not get canvas context');
      }

      ctx.drawImage(video, 0, 0);
      const imageBitmap = await createImageBitmap(canvas);
      
      if (onFrameCapture) {
        onFrameCapture(imageBitmap);
      }

      return imageBitmap;
    } catch (err) {
      console.error('Error capturing frame:', err);
      return null;
    }
  };

    // Expose methods via ref
    useImperativeHandle(ref, () => ({
      captureFrame,
      getVideoElement: () => videoRef.current,
    }));

    if (error) {
      return (
        <div className={`flex items-center justify-center bg-black rounded-lg ${className}`}>
          <div className="text-center p-8">
            <p className="text-red-500 mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className={`relative bg-black rounded-lg overflow-hidden ${className}`}>
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
            <div className="text-white">Loading camera...</div>
          </div>
        )}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
          style={{ transform: cameraFacingMode === 'user' ? 'scaleX(-1)' : 'none' }}
        />
      </div>
    );
  }
);

CameraFeed.displayName = 'CameraFeed';

export default CameraFeed;

// Helper function to capture frame from video element
export function captureFrameFromVideo(video: HTMLVideoElement): Promise<ImageBitmap | null> {
  return new Promise((resolve) => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        resolve(null);
        return;
      }

      ctx.drawImage(video, 0, 0);
      createImageBitmap(canvas).then(resolve).catch(() => resolve(null));
    } catch (err) {
      console.error('Error capturing frame:', err);
      resolve(null);
    }
  });
}

