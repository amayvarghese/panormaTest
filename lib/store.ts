import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface CapturedImage {
  id: string;
  imageData: ImageBitmap | string; // Base64 or ImageBitmap
  timestamp: number;
  orientation?: {
    alpha: number;
    beta: number;
    gamma: number;
  };
}

interface PanoramaState {
  isCapturing: boolean;
  capturedImages: CapturedImage[];
  currentOrientation: {
    alpha: number;
    beta: number;
    gamma: number;
  } | null;
  stitchedPanorama: string | null; // Base64 or blob URL
  cameraFacingMode: 'user' | 'environment';
  progress: number; // 0-100
  error: string | null;
  
  // Actions
  startCapture: () => void;
  stopCapture: () => void;
  addImage: (image: CapturedImage) => void;
  clearImages: () => void;
  setOrientation: (orientation: { alpha: number; beta: number; gamma: number }) => void;
  setStitchedPanorama: (panorama: string | null) => void;
  setCameraFacingMode: (mode: 'user' | 'environment') => void;
  setProgress: (progress: number) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  isCapturing: false,
  capturedImages: [],
  currentOrientation: null,
  stitchedPanorama: null,
  cameraFacingMode: 'environment' as const,
  progress: 0,
  error: null,
};

export const usePanoramaStore = create<PanoramaState>()(
  persist(
    (set) => ({
      ...initialState,
      
      startCapture: () => set({ isCapturing: true, error: null, progress: 0 }),
      
      stopCapture: () => set({ isCapturing: false }),
      
      addImage: (image) => set((state) => ({
        capturedImages: [...state.capturedImages, image],
        progress: Math.min(100, ((state.capturedImages.length + 1) / 12) * 100),
      })),
      
      clearImages: () => set({ capturedImages: [], progress: 0 }),
      
      setOrientation: (orientation) => set({ currentOrientation: orientation }),
      
      setStitchedPanorama: (panorama) => set({ stitchedPanorama: panorama }),
      
      setCameraFacingMode: (mode) => set({ cameraFacingMode: mode }),
      
      setProgress: (progress) => set({ progress }),
      
      setError: (error) => set({ error }),
      
      reset: () => set(initialState),
    }),
    {
      name: 'panorama-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        capturedImages: state.capturedImages.map(img => ({
          ...img,
          imageData: typeof img.imageData === 'string' ? img.imageData : '',
        })),
        stitchedPanorama: state.stitchedPanorama,
        cameraFacingMode: state.cameraFacingMode,
      }),
    }
  )
);

