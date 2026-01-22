# CNN MNIST Visualizer: Quick Start Guide

**TL;DR Version for Busy Developers** ⚡

---

## Your Weights Status: ✅ READY TO GO

```
✅ TensorFlow.js format (model.json + group1-shard1of1.bin)
✅ 45 epochs ready (epoch_0 through epoch_44)
✅ Proper CNN architecture (Conv2D → MaxPool → Conv2D → MaxPool → Dense)
✅ Float32 precision weights
✅ All weights are in public/models/ already
```

---

## Quick Technical Comparison

| Aspect | Reference MLP | Your CNN |
|--------|---|---|
| **Layer Type** | Dense only | Conv2D + Dense |
| **Weight Shape** | 2D [output, input] | 4D + 2D |
| **Viz Strategy** | Draw connections between neurons | Feature activation maps |
| **Epochs** | ~35 | **45** ✨ |
| **Data Format** | Float16 (compressed) | Float32 (more precise) |

---

## Critical Architectural Differences

### MLP Visualization (Reference)
```
Input [784] → Dense[128] → Dense[64] → Output[10]
    ↓ user draws digit
    ↓ propagate through network
    ↓ visualize as 3D node cloud with connection lines
    ↓ thicker/brighter lines = stronger weights
```

### CNN Visualization (Your Project) - REQUIRED CHANGE
```
Input [28×28×1]
    ↓ draw digit
    ↓ Conv2D(16 filters, 3×3) → [26×26×16] 
        → visualize as 16 heatmaps in grid
    ↓ MaxPooling → [13×13×16]
    ↓ Conv2D(32 filters) → [11×11×32]
        → visualize as 32 heatmaps
    ↓ Flatten [800]
    ↓ Dense[64] (here you CAN do MLP-style viz)
    ↓ Dense[10] (output probabilities)
```

**Key Insight:** You can't visualize Conv2D as simple connections. Instead, visualize the **activation maps** (heatmaps) that show what each filter "sees".

---

## Implementation Path (Fastest Route)

### Option A: Canvas-Only (Simplest) - 5-7 Days
1. Draw 28×28 grid (user input)
2. Load model for selected epoch
3. Run inference → capture intermediate activations
4. Draw feature maps as 2D heatmaps on canvas
5. Show output as bar chart
6. Add timeline slider to switch epochs

**Stack:** Next.js + TensorFlow.js + Canvas 2D + React

### Option B: Hybrid 3D (Medium) - 10-14 Days
1. Everything from Option A +
2. Use Three.js for Dense layers (similar to Reference)
3. Animate between Conv outputs and Dense layer

**Stack:** Next.js + TensorFlow.js + Canvas 2D + Three.js

### Option C: Full 3D (Most Complex) - 15-20 Days
1. Entire visualization in 3D (Three.js)
2. Conv layers rendered as 3D voxel grids
3. Smooth animation between spatial layers
4. Interactive layer inspection

---

## File You Need to Create

### `metadata.json` (Required)
```json
{
  "epochs": [
    {
      "epoch": 0,
      "label": "Initialization",
      "testAccuracy": null,
      "trainingLoss": null,
      "description": "Random weights"
    },
    {
      "epoch": 1,
      "label": "Epoch 1",
      "testAccuracy": 0.92,
      "trainingLoss": 0.35,
      "description": "After 1st full pass"
    },
    // ... repeat for epochs 2-44
  ]
}
```

**Where to get test accuracy/loss?** Check your training logs for each checkpoint.

---

## Simplest Working Example (Copy-Paste Starter)

### 1. Create Next.js Project
```bash
npx create-next-app@latest cnn-mnist-vis --typescript --tailwind --app
cd cnn-mnist-vis
npm install tensorflow @tensorflow/tfjs-dist
```

### 2. Copy Models to Public
```bash
cp -r MNIST-CNN/exports/student_wieghts_visualizer_steps_tfjs/* public/models/
```

### 3. Create `app/page.tsx`
```typescript
'use client';

import { useState, useRef, useEffect } from 'react';
import * as tf from '@tensorflow/tfjs';

export default function Page() {
  const [pixels, setPixels] = useState(new Float32Array(28 * 28));
  const [epoch, setEpoch] = useState(0);
  const [predictions, setPredictions] = useState<number[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Handle drawing
  const handleDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * 28);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * 28);
    
    if (x < 0 || x >= 28 || y < 0 || y >= 28) return;
    pixels[y * 28 + x] = Math.min(1, pixels[y * 28 + x] + 0.15);
    setPixels(new Float32Array(pixels));
  };
  
  // Run inference
  useEffect(() => {
    (async () => {
      try {
        const model = await tf.loadLayersModel(`/models/epoch_${epoch}/model.json`);
        const input = tf.tensor4d(pixels, [1, 28, 28, 1]);
        const output = model.predict(input) as tf.Tensor;
        const probs = await output.data();
        setPredictions(Array.from(probs));
        tf.dispose([input, output]);
      } catch (e) {
        console.error('Inference error:', e);
      }
    })();
  }, [pixels, epoch]);
  
  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-4xl font-bold mb-4">CNN MNIST Visualizer</h1>
      
      <div className="grid grid-cols-2 gap-8">
        {/* Left: Drawing Pad */}
        <div>
          <h2 className="text-xl font-bold mb-2">Draw a Digit</h2>
          <canvas
            ref={canvasRef}
            width={280}
            height={280}
            onMouseMove={handleDraw}
            className="border-2 border-gray-300 cursor-crosshair bg-white"
          />
          <button
            onClick={() => {
              setPixels(new Float32Array(28 * 28));
              const ctx = canvasRef.current?.getContext('2d');
              if (ctx) ctx.clearRect(0, 0, 280, 280);
            }}
            className="mt-2 px-4 py-2 bg-red-500 text-white rounded"
          >
            Clear
          </button>
        </div>
        
        {/* Right: Controls & Output */}
        <div>
          {/* Timeline Slider */}
          <div className="mb-4">
            <label className="block text-sm font-bold mb-2">
              Epoch: <span className="text-lg">{epoch}</span>
            </label>
            <input
              type="range"
              min="0"
              max="44"
              value={epoch}
              onChange={(e) => setEpoch(parseInt(e.target.value))}
              className="w-full"
            />
          </div>
          
          {/* Predictions */}
          <h2 className="text-xl font-bold mb-2">Predictions</h2>
          <div className="space-y-1">
            {predictions.map((prob, digit) => (
              <div key={digit} className="flex items-center gap-2">
                <span className="w-6 font-bold">{digit}</span>
                <div className="w-full bg-gray-200 h-6 rounded overflow-hidden">
                  <div
                    className="bg-blue-500 h-full transition-all"
                    style={{ width: `${prob * 100}%` }}
                  />
                </div>
                <span className="w-12 text-right text-sm">{(prob * 100).toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
```

**This gives you a working prototype in 30 minutes!**

---

## Weight File Verification

Run this to verify all 45 epochs are present:

```bash
# From your project root
for i in {0..44}; do
  if [ -f "public/models/epoch_$i/model.json" ] && [ -f "public/models/epoch_$i/group1-shard1of1.bin" ]; then
    echo "✅ Epoch $i: OK"
  else
    echo "❌ Epoch $i: MISSING"
  fi
done
```

---

## Performance Tips (Important!)

1. **Load only on demand** - Don't preload all 45 models
```typescript
// Good ✅
const model = await tf.loadLayersModel(`/models/epoch_${epoch}/model.json`);

// Bad ❌
const allModels = await Promise.all(
  Array.from({length: 45}, (_, i) => tf.loadLayersModel(`/models/epoch_${i}/model.json`))
);
```

2. **Cache the last model** - Users scrub back-and-forth
```typescript
let cachedModel = null;
let cachedEpoch = null;

async function getModel(epoch) {
  if (cachedEpoch === epoch && cachedModel) return cachedModel;
  if (cachedModel) cachedModel.dispose();
  cachedModel = await tf.loadLayersModel(...);
  cachedEpoch = epoch;
  return cachedModel;
}
```

3. **Dispose tensors** - Prevent memory leaks
```typescript
const output = model.predict(input) as tf.Tensor;
const data = await output.data();
tf.dispose([input, output]); // ← CRITICAL
```

---

## Hosting Options

| Platform | Cost | Setup | Best For |
|----------|------|-------|----------|
| **Vercel** | Free tier available | 5 min (git push) | Quick deployment, serverless |
| **Netlify** | Free tier available | 5 min (git push) | Similar to Vercel |
| **GitHub Pages** | Free | 10 min | Static export, budget |
| **Self-hosted** | $5-20/mo | 30 min | Full control, custom domain |

**Recommended:** Vercel (automatic deployments, Next.js optimized)

```bash
npm i -g vercel
vercel
```

---

## Common Issues & Fixes

### Issue: Model loading fails
```
Error: Failed to load "model.json"
```
**Fix:** Ensure paths in model.json match your file structure. Model.json references `group1-shard1of1.bin`, verify it exists.

### Issue: Inference is slow
**Fix:** Model caching isn't working. Add logging:
```typescript
console.time('inference');
const output = model.predict(input);
console.timeEnd('inference'); // Should be <100ms after first load
```

### Issue: Browser crashes when drawing
**Fix:** You're not disposing tensors. Add `tf.dispose()` calls.

### Issue: Button click feels laggy
**Fix:** Prediction is still running from previous input. Add loading state:
```typescript
const [loading, setLoading] = useState(false);

// In useEffect:
setLoading(true);
// ... inference ...
setLoading(false);

// On button:
<button disabled={loading}>
```

---

## When You're Done

1. ✅ Verify all features work
2. ✅ Test on mobile device
3. ✅ Run `npm run build` (check for errors)
4. ✅ Deploy to Vercel (push to GitHub)
5. ✅ Share link!

---

## Resources

- **TensorFlow.js Docs:** https://www.tensorflow.org/js/
- **Next.js Docs:** https://nextjs.org/docs
- **Reference Project:** https://github.com/DFin/Neural-Network-Visualisation
- **Canvas API:** https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API

---

## Need Help?

Check the main `ARCHITECTURE_ANALYSIS_AND_DEPLOYMENT_GUIDE.md` for:
- Detailed component APIs
- Optimization strategies
- 3D visualization setup
- Deployment troubleshooting

Good luck! 🚀
