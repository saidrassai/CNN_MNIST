# 🚀 Quick Start Reference

## 5-Minute Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy models
npm run copy-models
# (or manually: cp -r ../../MNIST-CNN/exports/student_wieghts_visualizer_steps_tfjs/epoch_* public/models/)

# 3. Start development server
npm run dev

# 4. Open browser
# Visit: http://localhost:3000
```

## Essential Commands

```bash
npm run dev           # Start dev server (http://localhost:3000)
npm run build         # Build for production
npm run start         # Start production server
npm run type-check    # TypeScript validation
npm run lint          # ESLint
npm run format        # Prettier formatting
npm run copy-models   # Copy models from MNIST-CNN
```

## Project Structure at a Glance

```
cnn-mnist-visualizer/
├── app/                    # Next.js app directory
│   ├── page.tsx           # Home page
│   ├── layout.tsx         # Root layout
│   ├── visualizer/        # Visualizer page
│   └── components/        # React components
├── lib/                   # Utilities
│   ├── tf/               # TensorFlow.js utilities
│   ├── visualization/    # Canvas rendering
│   └── hooks/           # Custom React hooks
├── types/               # TypeScript definitions
├── public/models/       # ← Copy 45 epochs here
└── [config files]
```

## Key Technologies

| Technology | Purpose | Version |
|-----------|---------|---------|
| Next.js | React framework | 15.0 |
| React | UI library | 18.2 |
| TypeScript | Type safety | 5.3 |
| TensorFlow.js | ML inference | 4.20 |
| Tailwind CSS | Styling | 3.4 |
| Three.js | 3D graphics | r128 |

## Component Quick Reference

### Drawing Interface
```tsx
<DigitCanvas 
  ref={canvasRef}
  isLoading={false}
  onInference={() => {}}
/>
```

### Timeline Control
```tsx
<TimelineSlider
  currentEpoch={0}
  onEpochChange={(epoch) => {}}
  maxEpochs={45}
/>
```

### Feature Maps
```tsx
<FeatureMapDisplay
  epoch={0}
  isLoading={false}
  onRenderComplete={() => {}}
/>
```

### Network Architecture
```tsx
<NetworkInfo epoch={0} />
```

### Predictions
```tsx
<PredictionChart 
  canvasRef={canvasRef}
  epoch={0}
/>
```

## Useful Hooks

```tsx
// Load model for specific epoch
const { model, isLoading, error } = useModelLoader(epoch);

// Handle canvas drawing
const { startDrawing, draw, stopDrawing, clearCanvas } = 
  useCanvasDrawing(canvasRef);

// Extract pixels from canvas
const { getPixels } = useCanvasPixels(canvasRef);

// Manage timeline
const { currentEpoch, setCurrentEpoch, isAutoPlay, setIsAutoPlay } = 
  useTimeline(45);
```

## File Organization

### To add a new component:
```bash
# Create component
touch app/components/[Category]/[Component].tsx

# Template:
export function [Component]() {
  return <div>...</div>;
}
```

### To add a utility:
```bash
# Create in lib/
touch lib/[category]/[utility].ts

# Export from parent index
echo "export * from './[utility]';" >> lib/[category]/index.ts
```

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `Module not found` | `npm install && npm run build` |
| Models 404 | Check `public/models/epoch_*/` folders exist |
| Port in use | `npm run dev -- -p 3001` |
| Out of memory | `export NODE_OPTIONS=--max-old-space-size=4096` |
| TypeScript errors | `npm run type-check` to see all issues |

## Environment Variables

```env
NEXT_PUBLIC_MODEL_PATH=/models
NEXT_PUBLIC_MAX_EPOCHS=45
NEXT_PUBLIC_CACHE_SIZE=3
NEXT_PUBLIC_ENABLE_PRELOADING=true
```

## Deployment

### Local Testing
```bash
npm run build
npm run start
```

### Deploy to Vercel
```bash
git push origin main
# Then deploy via Vercel dashboard
```

## Performance Tips

- Models are cached after first load
- Adjacent epochs preload automatically
- Only last 3 models kept in memory
- Use Firefox DevTools for WebGL profiling

## Resources

- 📖 [README.md](./README.md) - Full documentation
- 🛠️ [SETUP.md](./SETUP.md) - Installation guide
- 📋 [PROJECT_COMPLETION_REPORT.md](./PROJECT_COMPLETION_REPORT.md) - What's implemented

## Common Tasks

### Change theme colors
Edit: `tailwind.config.ts` → extend colors

### Add new visualization mode
1. Create renderer in `lib/visualization/`
2. Add canvas component in `app/components/`
3. Export from utilities
4. Use in visualizer page

### Adjust model caching
Edit: `lib/tf/modelLoader.ts` → `modelCache.set()` logic

### Customize drawing canvas size
Edit: `app/components/Canvas/DigitCanvas.tsx` → canvas.width/height

## Next Steps After Setup

1. ✅ Run locally: `npm run dev`
2. ✅ Test drawing: Draw digit on canvas
3. ✅ Test timeline: Drag slider to different epochs
4. ✅ Build: `npm run build`
5. ✅ Deploy: Push to GitHub, deploy via Vercel

## Need Help?

1. Check SETUP.md for detailed instructions
2. Review inline code comments
3. TypeScript will catch most errors
4. Use `npm run type-check` to validate

---

**Last Updated:** 2024  
**Status:** Ready for development  
**Next Phase:** Implement inference and feature map rendering
