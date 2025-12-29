'use client';

import { useEffect, useRef, useState } from 'react';
import { calculateGuidePosition, OrientationSmoother, type Orientation } from '@/lib/panoramaUtils';
import { usePanoramaStore } from '@/lib/store';

interface PanoramaGuidesProps {
  containerWidth: number;
  containerHeight: number;
  onAlignment?: () => void;
  targetImages?: number;
  capturedCount?: number;
}

export default function PanoramaGuides({
  containerWidth,
  containerHeight,
  onAlignment,
  targetImages = 12,
  capturedCount = 0,
}: PanoramaGuidesProps) {
  const [guidePosition, setGuidePosition] = useState({ x: 0, y: 0 });
  const [isAligned, setIsAligned] = useState(false);
  const smootherRef = useRef<OrientationSmoother | null>(null);
  const lastAlignmentRef = useRef<Orientation | null>(null);
  const alignmentCheckRef = useRef<number | null>(null);
  const currentOrientation = usePanoramaStore((state) => state.currentOrientation);
  const capturedImages = usePanoramaStore((state) => state.capturedImages);

  useEffect(() => {
    if (!currentOrientation) return;

    if (!smootherRef.current) {
      smootherRef.current = new OrientationSmoother(currentOrientation, 0.25);
    }

    const smoothed = smootherRef.current.update(currentOrientation);
    const position = calculateGuidePosition(
      smoothed,
      containerWidth,
      containerHeight,
      80
    );
    setGuidePosition(position);

    // Update last alignment reference when images are captured
    if (capturedImages.length > 0) {
      const lastImage = capturedImages[capturedImages.length - 1];
      if (lastImage.orientation) {
        lastAlignmentRef.current = lastImage.orientation;
      }
    }

    // Check alignment with last captured image
    if (capturedImages.length > 0 && lastAlignmentRef.current) {
      const lastImage = capturedImages[capturedImages.length - 1];
      if (lastImage.orientation) {
        const angleDiff = Math.abs(smoothed.alpha - lastImage.orientation.alpha);
        const normalizedDiff = Math.min(angleDiff, 360 - angleDiff);
        // Aligned when we've rotated 30-45° from last capture
        const aligned = normalizedDiff >= 30 && normalizedDiff <= 45;

        setIsAligned(aligned);

        if (aligned && onAlignment) {
          // Debounce alignment trigger to prevent multiple captures
          if (alignmentCheckRef.current) {
            clearTimeout(alignmentCheckRef.current);
          }
          alignmentCheckRef.current = window.setTimeout(() => {
            if (onAlignment) {
              onAlignment();
            }
          }, 300);
        }
      }
    } else if (capturedImages.length === 0) {
      // First capture - allow immediately when ready
      setIsAligned(true);
    }
  }, [currentOrientation, containerWidth, containerHeight, capturedImages, onAlignment]);

  const centerX = containerWidth / 2;
  const centerY = containerHeight / 2;
  const centerRadius = 80;
  const guideRadius = 30;

  // Calculate positions for progress indicators (small dots around the circle)
  const progressDots = Array.from({ length: targetImages }).map((_, index) => {
    const angle = (index / targetImages) * 2 * Math.PI;
    const radius = Math.min(containerWidth, containerHeight) / 2 - centerRadius - 80;
    return {
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius,
      captured: index < capturedCount,
    };
  });

  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      width={containerWidth}
      height={containerHeight}
    >
      {/* Center circle (fixed target) */}
      <circle
        cx={centerX}
        cy={centerY}
        r={centerRadius}
        fill="none"
        stroke="rgba(255, 255, 255, 0.6)"
        strokeWidth="3"
        strokeDasharray="5,5"
      />

      {/* Progress indicator dots */}
      {progressDots.map((dot, index) => (
        <circle
          key={index}
          cx={dot.x}
          cy={dot.y}
          r={dot.captured ? 8 : 5}
          fill={dot.captured ? '#10b981' : 'rgba(255, 255, 255, 0.3)'}
          stroke={dot.captured ? '#059669' : 'rgba(255, 255, 255, 0.5)'}
          strokeWidth="2"
        />
      ))}

      {/* Moving guide dot (follows device orientation) - Green when aligned, Blue when not */}
      <circle
        cx={guidePosition.x}
        cy={guidePosition.y}
        r={guideRadius}
        fill={isAligned ? 'rgba(16, 185, 129, 0.4)' : 'rgba(59, 130, 246, 0.3)'}
        stroke={isAligned ? '#10b981' : '#3b82f6'}
        strokeWidth={isAligned ? '4' : '3'}
      >
        {!isAligned && (
          <animate
            attributeName="opacity"
            values="0.5;0.8;0.5"
            dur="1.5s"
            repeatCount="indefinite"
          />
        )}
        {isAligned && (
          <animate
            attributeName="opacity"
            values="0.7;1;0.7"
            dur="0.8s"
            repeatCount="indefinite"
          />
        )}
      </circle>

      {/* Arrow pointing to guide dot */}
      {capturedImages.length > 0 && (
        <line
          x1={centerX}
          y1={centerY}
          x2={guidePosition.x}
          y2={guidePosition.y}
          stroke="rgba(255, 255, 255, 0.4)"
          strokeWidth="2"
          strokeDasharray="3,3"
        />
      )}

      {/* Alignment indicator - pulsing green ring when aligned */}
      {isAligned && capturedImages.length > 0 && (
        <circle
          cx={centerX}
          cy={centerY}
          r={centerRadius + 10}
          fill="none"
          stroke="#10b981"
          strokeWidth="4"
          opacity="0.5"
        >
          <animate
            attributeName="r"
            values={`${centerRadius + 10};${centerRadius + 20};${centerRadius + 10}`}
            dur="0.8s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0.5;0;0.5"
            dur="0.8s"
            repeatCount="indefinite"
          />
        </circle>
      )}
    </svg>
  );
}
