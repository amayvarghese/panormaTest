'use client';

import { useEffect, useRef } from 'react';

interface PannellumViewerProps {
  panorama: string; // Base64 or URL
  className?: string;
  height?: number;
  autoLoad?: boolean;
  autoRotate?: number; // Degrees per second
  showControls?: boolean;
}

export default function PannellumViewer({
  panorama,
  className = '',
  height = 400,
  autoLoad = true,
  autoRotate = 0,
  showControls = true,
}: PannellumViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<any>(null);
  const scriptLoadedRef = useRef(false);

  useEffect(() => {
    // Load Pannellum CSS and JS
    const loadPannellum = async () => {
      if (typeof window === 'undefined' || scriptLoadedRef.current) return;

      // Check if already loaded
      if ((window as any).pannellum) {
        scriptLoadedRef.current = true;
        return;
      }

      // Load CSS
      const cssLink = document.createElement('link');
      cssLink.rel = 'stylesheet';
      cssLink.href = 'https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.css';
      document.head.appendChild(cssLink);

      // Load JS
      return new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.js';
        script.async = true;
        script.onload = () => {
          scriptLoadedRef.current = true;
          resolve();
        };
        script.onerror = () => {
          reject(new Error('Failed to load Pannellum'));
        };
        document.head.appendChild(script);
      });
    };

    const initViewer = () => {
      if (!containerRef.current || !(window as any).pannellum) return;

      // Clear existing viewer
      if (viewerRef.current) {
        try {
          viewerRef.current.destroy();
        } catch (e) {
          console.error('Error destroying viewer:', e);
        }
      }

      const container = containerRef.current;
      container.innerHTML = ''; // Clear container

      const config: any = {
        type: 'equirectangular',
        panorama: panorama,
        autoLoad: autoLoad,
        autoRotate: autoRotate,
        showControls: showControls,
        showFullscreenCtrl: true,
        showZoomCtrl: true,
        keyboardZoom: true,
        mouseZoom: true,
        hfov: 100,
        minHfov: 50,
        maxHfov: 150,
      };

      try {
        viewerRef.current = (window as any).pannellum.viewer(container, config);
      } catch (error) {
        console.error('Error initializing Pannellum viewer:', error);
      }
    };

    loadPannellum()
      .then(() => {
        // Small delay to ensure Pannellum is fully initialized
        setTimeout(initViewer, 100);
      })
      .catch((error) => {
        console.error('Error loading Pannellum:', error);
      });

    return () => {
      if (viewerRef.current) {
        try {
          viewerRef.current.destroy();
        } catch (e) {
          // Ignore errors during cleanup
        }
      }
    };
  }, [panorama, autoLoad, autoRotate, showControls]);

  return (
    <div
      ref={containerRef}
      className={`rounded-lg overflow-hidden ${className}`}
      style={{ height: `${height}px`, width: '100%' }}
    />
  );
}

