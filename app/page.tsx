'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { usePanoramaStore } from '@/lib/store';

export default function HomePage() {
  const router = useRouter();
  const stitchedPanorama = usePanoramaStore((state) => state.stitchedPanorama);
  const capturedImages = usePanoramaStore((state) => state.capturedImages);

  useEffect(() => {
    // Check if there's a completed panorama to view
    if (stitchedPanorama) {
      // Optional: Auto-redirect to viewer
      // router.push('/panorama/viewer');
    }
  }, [stitchedPanorama, router]);

  const handleStartCapture = () => {
    router.push('/panorama/capture');
  };

  const handleViewPanorama = () => {
    router.push('/panorama/viewer');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900 text-white">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <header className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            360° Panorama
          </h1>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            Capture stunning 360° panoramic images using your device camera
          </p>
        </header>

        {/* Main Content */}
        <div className="max-w-4xl mx-auto">
          {/* Feature Cards */}
          <div className="grid md:grid-cols-3 gap-6 mb-12">
            <div className="bg-gray-800/50 backdrop-blur-sm rounded-lg p-6 border border-gray-700">
              <div className="text-4xl mb-4">📷</div>
              <h3 className="text-xl font-semibold mb-2">Camera Access</h3>
              <p className="text-gray-400">
                Use your device camera to capture overlapping images
              </p>
            </div>

            <div className="bg-gray-800/50 backdrop-blur-sm rounded-lg p-6 border border-gray-700">
              <div className="text-4xl mb-4">🔄</div>
              <h3 className="text-xl font-semibold mb-2">Auto-Capture</h3>
              <p className="text-gray-400">
                Guided capture with device orientation tracking
              </p>
            </div>

            <div className="bg-gray-800/50 backdrop-blur-sm rounded-lg p-6 border border-gray-700">
              <div className="text-4xl mb-4">✨</div>
              <h3 className="text-xl font-semibold mb-2">Smart Stitching</h3>
              <p className="text-gray-400">
                Automatic panorama stitching with OpenCV
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
            <button
              onClick={handleStartCapture}
              className="px-8 py-4 bg-blue-600 hover:bg-blue-700 rounded-lg text-lg font-semibold shadow-lg hover:shadow-xl transition-all w-full sm:w-auto"
            >
              Start New Capture
            </button>

            {stitchedPanorama && (
              <button
                onClick={handleViewPanorama}
                className="px-8 py-4 bg-purple-600 hover:bg-purple-700 rounded-lg text-lg font-semibold shadow-lg hover:shadow-xl transition-all w-full sm:w-auto"
              >
                View Last Panorama
              </button>
            )}
          </div>

          {/* Instructions */}
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-lg p-8 border border-gray-700">
            <h2 className="text-2xl font-semibold mb-4">How to Use</h2>
            <ol className="space-y-3 text-gray-300">
              <li className="flex items-start">
                <span className="font-semibold text-blue-400 mr-3">1.</span>
                <span>
                  Click &quot;Start New Capture&quot; and grant camera and orientation permissions
                </span>
              </li>
              <li className="flex items-start">
                <span className="font-semibold text-blue-400 mr-3">2.</span>
                <span>
                  Rotate your device slowly in a circle. The app will automatically capture 12 images
                </span>
              </li>
              <li className="flex items-start">
                <span className="font-semibold text-blue-400 mr-3">3.</span>
                <span>
                  Watch the guide dots to ensure proper overlap between captures
                </span>
              </li>
              <li className="flex items-start">
                <span className="font-semibold text-blue-400 mr-3">4.</span>
                <span>
                  Click &quot;Finish&quot; when done. The panorama will be stitched automatically
                </span>
              </li>
              <li className="flex items-start">
                <span className="font-semibold text-blue-400 mr-3">5.</span>
                <span>
                  View your 360° panorama and export or share it
                </span>
              </li>
            </ol>
          </div>

          {/* Status */}
          {capturedImages.length > 0 && (
            <div className="mt-8 bg-blue-900/50 backdrop-blur-sm rounded-lg p-6 border border-blue-700">
              <p className="text-center">
                You have {capturedImages.length} captured image{capturedImages.length !== 1 ? 's' : ''} in progress
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="text-center py-8 text-gray-400">
        <p>Built with Next.js 15, OpenCV.js, and Pannellum</p>
      </footer>
    </div>
  );
}
