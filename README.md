# 360° Panorama Capture

A full-stack React application built with Next.js 15, TypeScript, and Tailwind CSS that enables users to capture 360° panoramic images using their device camera, similar to OpenCamera's panorama mode.

![Next.js](https://img.shields.io/badge/Next.js-15-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-38bdf8)

## Features

- 📷 **Camera Access**: Front and back camera support with responsive viewport (mobile-first, landscape/portrait adaptive)
- 🔄 **Guided Capture**: Device orientation tracking with visual guides (central circle + moving dots)
- ⚡ **Auto-Capture**: Automatic image capture when guides align (8-12 images with 30-45° overlap)
- 🎨 **Smart Stitching**: OpenCV.js-based feature detection (ORB), image alignment, and multi-band blending
- 🌐 **360° Viewer**: Pannellum integration for immersive panorama viewing
- 💾 **Offline Storage**: IndexedDB for automatic saving and offline access
- 📤 **Export & Share**: High-resolution PNG/JPG export and native sharing API
- 🎯 **Mobile Optimized**: Throttled captures, progressive loading, 720p max resolution
- 🌙 **Dark Mode**: Beautiful dark/light theme support

## Tech Stack

- **Framework**: Next.js 15 (App Router) + React 19
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Computer Vision**: OpenCV.js (WASM)
- **Panorama Viewer**: Pannellum
- **Storage**: IndexedDB
- **Deployment**: Vercel

## Prerequisites

- Node.js 18+ and npm/yarn/pnpm
- A device with camera and orientation sensors (mobile device recommended)
- Modern browser with WebRTC and Device Orientation API support

## Installation

1. **Clone the repository**

```bash
git clone <repository-url>
cd pano360
```

2. **Install dependencies**

```bash
npm install
# or
yarn install
# or
pnpm install
```

3. **Run the development server**

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

4. **Open your browser**

Navigate to [http://localhost:3000](http://localhost:3000)

## Usage

### Capturing a Panorama

1. **Start Capture**: Click "Start New Capture" on the home page
2. **Grant Permissions**: Allow camera and device orientation access when prompted
3. **Rotate Device**: Slowly rotate your device in a circle while keeping it level
4. **Watch Guides**: The app will automatically capture images when the guide dots align
5. **Finish**: Click "Finish" when you've captured 8-12 images (minimum 2 required)
6. **View Result**: Your stitched panorama will be displayed in the 360° viewer

### Tips for Best Results

- **Keep device level**: Avoid tilting up or down
- **Rotate slowly**: Allow 1-2 seconds between captures
- **Maintain overlap**: Ensure 30-45° overlap between images
- **Good lighting**: Capture in well-lit environments
- **Stable position**: Keep device steady during capture

### Viewing and Exporting

- **Navigate**: Drag to look around, scroll to zoom
- **Export**: Click "Export JPG" or "Export PNG" to download
- **Share**: Use the "Share" button for native sharing (mobile) or download fallback
- **New Capture**: Click "Capture New Panorama" to start over

## Project Structure

```
pano360/
├── app/
│   ├── layout.tsx              # Root layout with metadata
│   ├── page.tsx                # Landing page
│   ├── panorama/
│   │   ├── capture/
│   │   │   └── page.tsx        # Capture interface
│   │   └── viewer/
│   │       └── page.tsx        # Panorama viewer
├── components/
│   ├── CameraFeed.tsx          # Camera access component
│   ├── PanoramaGuides.tsx      # Visual guide overlays
│   ├── PannellumViewer.tsx     # 360° viewer wrapper
│   └── Stitcher.tsx            # Stitching progress UI
├── lib/
│   ├── store.ts                # Zustand state management
│   ├── opencv.ts               # OpenCV.js wrapper
│   ├── panoramaUtils.ts        # Math utilities
│   └── db.ts                   # IndexedDB utilities
├── public/
│   └── manifest.json           # PWA manifest
├── vercel.json                 # Vercel configuration
└── package.json
```

## Deployment

### Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=<your-repo-url>)

Or manually:

```bash
npm install -g vercel
vercel
```

The app will automatically:
- Build and optimize for production
- Configure headers for camera/gyroscope permissions
- Set up edge functions for image processing

### Environment Variables

No environment variables required for basic functionality. OpenCV.js and Pannellum are loaded from CDN.

## Development

### Key Components

#### CameraFeed
Handles camera access via `getUserMedia`, supports front/back camera switching, and provides frame capture functionality.

#### PanoramaGuides
Visual overlay component that displays:
- Fixed central circle (target)
- Progress dots around the circle
- Moving guide dot (follows device orientation)
- Alignment indicators

#### Stitcher
Manages the panorama stitching process using OpenCV.js:
- Feature detection (ORB)
- Feature matching
- Homography computation
- Image warping and blending

#### PannellumViewer
Wraps Pannellum library for 360° panorama viewing with controls.

### State Management

The app uses Zustand for state management with persistence to localStorage:

- `isCapturing`: Capture session active state
- `capturedImages`: Array of captured image data
- `currentOrientation`: Device orientation data
- `stitchedPanorama`: Final stitched panorama (base64)
- `cameraFacingMode`: Camera facing direction
- `progress`: Capture/stitching progress (0-100)

### Device Orientation

The app uses the Device Orientation API to track device rotation:
- `alpha`: Compass direction (0-360°)
- `beta`: Front-back tilt (-180 to 180°)
- `gamma`: Left-right tilt (-90 to 90°)

On iOS 13+, explicit permission is required.

## Browser Compatibility

- ✅ Chrome/Edge 90+
- ✅ Firefox 88+
- ✅ Safari 14+ (iOS 13+)
- ✅ Opera 76+

**Required APIs:**
- MediaDevices.getUserMedia
- DeviceOrientationEvent
- IndexedDB
- Canvas API
- Web Workers (for stitching)

## Performance Optimizations

- **Image Resolution**: Limited to 720p (1280x720) for faster processing
- **Throttled Captures**: Prevents rapid consecutive captures
- **Progressive Loading**: Images loaded asynchronously
- **Web Workers**: Stitching runs in background thread
- **Image Compression**: JPEG quality set to 90% for balance

## Known Limitations

1. **Stitching Quality**: Simplified stitching algorithm - professional results may require more sophisticated processing
2. **Parallax**: Parallax errors may occur with close objects
3. **Processing Time**: Stitching can take 10-30 seconds depending on image count and device
4. **Memory**: Large panoramas may cause memory issues on low-end devices

## Troubleshooting

### Camera Not Accessing
- Check browser permissions
- Ensure HTTPS (required for getUserMedia)
- Try refreshing the page

### Orientation Not Working
- Grant orientation permissions (iOS 13+)
- Ensure device has gyroscope
- Try on mobile device (desktop orientation may not be accurate)

### Stitching Fails
- Ensure minimum 2 images captured
- Check for sufficient overlap between images
- Try capturing in better lighting
- Reduce number of images (8 instead of 12)

### Poor Stitching Quality
- Ensure consistent rotation speed
- Maintain level device orientation
- Capture in good lighting
- Ensure proper overlap (30-45°)

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- [OpenCV.js](https://docs.opencv.org/4.x/d5/d10/tutorial_js_root.html) for computer vision capabilities
- [Pannellum](https://pannellum.org/) for 360° panorama viewing
- [Next.js](https://nextjs.org/) for the amazing framework
- [Tailwind CSS](https://tailwindcss.com/) for styling

## Support

For issues and questions, please open an issue on GitHub.

---

Built with ❤️ using Next.js 15, TypeScript, and OpenCV.js
