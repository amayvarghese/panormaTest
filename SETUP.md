# Setup Instructions

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Run development server**
   ```bash
   npm run dev
   ```

3. **Open in browser**
   Navigate to `http://localhost:3000`

## Important Notes

### Dependencies

This project uses:
- **Zustand** for state management (installed via npm)
- **OpenCV.js** loaded from CDN at runtime (no npm package needed)
- **Pannellum** loaded from CDN at runtime (no npm package needed)

### Browser Requirements

- **HTTPS required** for camera access (or localhost for development)
- Modern browser with WebRTC support
- Device with camera and orientation sensors (for full functionality)

### Mobile Testing

For best results, test on a mobile device:
- iOS 13+ Safari (requires orientation permission)
- Chrome/Edge on Android
- Ensure HTTPS or use ngrok/tunnel for testing

### Permissions

The app requires:
1. **Camera permission** - for capturing images
2. **Device orientation permission** (iOS 13+) - for tracking rotation

### Troubleshooting

#### Camera not working
- Ensure you're on HTTPS or localhost
- Check browser permissions
- Try a different browser

#### Orientation not working
- On iOS, manually grant orientation permission
- Ensure device has gyroscope
- Try on mobile device (desktop orientation may be inaccurate)

#### Stitching fails
- Ensure at least 2 images captured
- Check for sufficient overlap
- Try capturing in better lighting

