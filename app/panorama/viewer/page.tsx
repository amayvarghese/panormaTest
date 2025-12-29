'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import PannellumViewer from '@/components/PannellumViewer';
import { usePanoramaStore } from '@/lib/store';
import { imageBitmapToBlob } from '@/lib/panoramaUtils';

export default function ViewerPage() {
  const router = useRouter();
  const stitchedPanorama = usePanoramaStore((state) => state.stitchedPanorama);
  const capturedImages = usePanoramaStore((state) => state.capturedImages);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (!stitchedPanorama) {
      router.push('/');
    }
  }, [stitchedPanorama, router]);

  const handleExport = async (format: 'png' | 'jpg') => {
    if (!stitchedPanorama) return;

    try {
      setIsExporting(true);

      // Convert base64 to blob
      const response = await fetch(stitchedPanorama);
      const blob = await response.blob();

      // Create download link
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `panorama-${Date.now()}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting panorama:', error);
      alert('Failed to export panorama');
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    if (!stitchedPanorama) return;

    try {
      const response = await fetch(stitchedPanorama);
      const blob = await response.blob();
      const file = new File([blob], `panorama-${Date.now()}.jpg`, { type: 'image/jpeg' });

      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: '360° Panorama',
          text: 'Check out this panorama I created!',
          files: [file],
        });
      } else {
        // Fallback: copy to clipboard or download
        await handleExport('jpg');
      }
    } catch (error) {
      console.error('Error sharing panorama:', error);
      // Fallback to export
      await handleExport('jpg');
    }
  };

  const handleNewCapture = () => {
    usePanoramaStore.getState().reset();
    router.push('/panorama/capture');
  };

  if (!stitchedPanorama) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl mb-4">No panorama available</p>
          <button
            onClick={() => router.push('/')}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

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
        <h1 className="text-xl font-semibold">Panorama Viewer</h1>
        <div className="w-20" /> {/* Spacer for centering */}
      </header>

      {/* Viewer */}
      <div className="flex-1 p-4">
        <div className="bg-black rounded-lg overflow-hidden mb-4">
          <PannellumViewer
            panorama={stitchedPanorama}
            height={600}
            autoLoad={true}
            autoRotate={0}
            showControls={true}
            className="w-full"
          />
        </div>

        {/* Info */}
        <div className="bg-gray-800 rounded-lg p-4 mb-4">
          <p className="text-sm text-gray-400">
            Captured {capturedImages.length} images • Drag to explore • Scroll to zoom
          </p>
        </div>

        {/* Controls */}
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleExport('jpg')}
              disabled={isExporting}
              className="px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg font-semibold"
            >
              {isExporting ? 'Exporting...' : 'Export JPG'}
            </button>
            <button
              onClick={() => handleExport('png')}
              disabled={isExporting}
              className="px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg font-semibold"
            >
              {isExporting ? 'Exporting...' : 'Export PNG'}
            </button>
          </div>

          <button
            onClick={handleShare}
            disabled={isExporting}
            className="w-full px-4 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg font-semibold"
          >
            Share
          </button>

          <button
            onClick={handleNewCapture}
            className="w-full px-4 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold"
          >
            Capture New Panorama
          </button>
        </div>
      </div>
    </div>
  );
}

