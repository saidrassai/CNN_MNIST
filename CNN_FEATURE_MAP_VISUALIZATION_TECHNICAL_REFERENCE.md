# CNN Feature Map Visualization: Technical Reference

**Detailed Guide for Conv2D → 2D Heatmap Rendering**

---

## Problem Statement

Your CNN produces 4D tensors at each conv layer:
- **Conv Layer 1 Output:** `[1, 26, 26, 16]` (batch, height, width, channels)
- **Conv Layer 2 Output:** `[1, 11, 11, 32]` (batch, height, width, channels)

You need to display this in a web browser for users to see what the network "sees".

---

## Solution: Feature Map Grid Visualization

### Visual Result
```
┌─────────────────────────────────────────────────┐
│  Conv Layer 1: 16 Filters (26×26 each)         │
├─────────────────────────────────────────────────┤
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐  │
│  │ Filter1│ │ Filter2│ │ Filter3│ │ Filter4│  │
│  │ Heat   │ │ Heat   │ │ Heat   │ │ Heat   │  │
│  │ map    │ │ map    │ │ map    │ │ map    │  │
│  └────────┘ └────────┘ └────────┘ └────────┘  │
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐  │
│  │ Filter5│ │ Filter6│ │ Filter7│ │ Filter8│  │
│  │        │ │        │ │        │ │        │  │
│  └────────┘ └────────┘ └────────┘ └────────┘  │
│  [... continues for 16 filters total ...]     │
└─────────────────────────────────────────────────┘
```

Each cell is a heatmap. Bright pixels = strong activation, dark = weak.

---

## Implementation: Step-by-Step

### Step 1: Extract Single Channel from 4D Tensor

**Input:** `[1, 26, 26, 16]` tensor from TensorFlow.js  
**Goal:** Extract channel #3 as 2D array `[26, 26]`

```typescript
async function extractChannel(tensor: tf.Tensor4D, channelIndex: number): Promise<Float32Array> {
  // Slice out channel at index
  const sliced = tf.slice(tensor, [0, 0, 0, channelIndex], [1, -1, -1, 1]);
  
  // Remove batch dimension
  const squeezed = tf.squeeze(sliced);
  
  // Convert to typed array
  const data = await squeezed.data();
  
  // Cleanup
  tf.dispose([sliced, squeezed]);
  
  return data as Float32Array;
}

// Usage:
const tensor = await model.predict(input) as tf.Tensor4D;
const channel3Data = await extractChannel(tensor, 3);
// channel3Data is now Float32Array with 26*26 = 676 values
```

### Step 2: Normalize Data to [0, 1]

Feature values can be negative (ReLU pre-activation). Normalize for color mapping.

```typescript
function normalizeData(data: Float32Array): {
  normalized: Float32Array,
  min: number,
  max: number
} {
  let min = Infinity;
  let max = -Infinity;
  
  // Find range
  for (let i = 0; i < data.length; i++) {
    if (data[i] < min) min = data[i];
    if (data[i] > max) max = data[i];
  }
  
  const range = max - min || 1; // Avoid division by zero
  const normalized = new Float32Array(data.length);
  
  for (let i = 0; i < data.length; i++) {
    normalized[i] = (data[i] - min) / range; // Now in [0, 1]
  }
  
  return { normalized, min, max };
}
```

### Step 3: Color Mapping - Choose a Palette

**Option A: Viridis (Scientific Standard)**
```typescript
function viridisColor(t: number): {r: number, g: number, b: number} {
  // t is in [0, 1]
  const viridis_r = Math.round(268.498 * Math.pow(t, 4) - 1501.67 * Math.pow(t, 3) + 2919.45 * Math.pow(t, 2) - 2123.8 * t + 313.688);
  const viridis_g = Math.round(-48.6007 * Math.pow(t, 4) + 261.007 * Math.pow(t, 3) - 424.385 * Math.pow(t, 2) + 310.147 * t + 23.5172);
  const viridis_b = Math.round(247.822 * Math.pow(t, 4) - 1296.93 * Math.pow(t, 3) + 2265.04 * Math.pow(t, 2) - 1650.25 * t + 440.353);
  
  return {
    r: Math.max(0, Math.min(255, viridis_r)),
    g: Math.max(0, Math.min(255, viridis_g)),
    b: Math.max(0, Math.min(255, viridis_b))
  };
}
```

**Option B: Jet (Popular in MATLAB)**
```typescript
function jetColor(t: number): {r: number, g: number, b: number} {
  const r = t > 0.5 ? Math.max(0, 2 - 2 * t) : 0;
  const g = t < 0.5 ? 2 * t : Math.max(0, 2 - 2 * t);
  const b = t < 0.5 ? 1 : Math.max(0, 2 * t - 1);
  
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255)
  };
}
```

**Option C: Hot (Black → Red → Yellow → White)**
```typescript
function hotColor(t: number): {r: number, g: number, b: number} {
  let r, g, b;
  
  if (t < 0.33) {
    r = Math.round(t * 255 / 0.33);
    g = 0;
    b = 0;
  } else if (t < 0.67) {
    r = 255;
    g = Math.round((t - 0.33) * 255 / 0.34);
    b = 0;
  } else {
    r = 255;
    g = 255;
    b = Math.round((t - 0.67) * 255 / 0.33);
  }
  
  return { r: Math.min(255, r), g: Math.min(255, g), b: Math.min(255, b) };
}
```

### Step 4: Render to Canvas

```typescript
async function renderFeatureMap(
  canvas: HTMLCanvasElement,
  tensor: tf.Tensor4D,
  channelIndex: number,
  width: number,
  height: number,
  colorMapFn: (t: number) => {r: number, g: number, b: number}
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D context');
  
  // Extract channel
  const channelData = await extractChannel(tensor, channelIndex);
  
  // Normalize
  const { normalized } = normalizeData(channelData);
  
  // Create image data
  const imageData = ctx.createImageData(width, height);
  const pixels = imageData.data;
  
  // Fill pixels
  for (let i = 0; i < normalized.length; i++) {
    const color = colorMapFn(normalized[i]);
    pixels[i * 4 + 0] = color.r;     // Red
    pixels[i * 4 + 1] = color.g;     // Green
    pixels[i * 4 + 2] = color.b;     // Blue
    pixels[i * 4 + 3] = 255;         // Alpha
  }
  
  // Draw to canvas
  ctx.putImageData(imageData, 0, 0);
}
```

### Step 5: Grid Layout - Multiple Channels

```typescript
async function renderFeatureMapGrid(
  containerElement: HTMLElement,
  tensor: tf.Tensor4D,
  numChannels: number,
  mapWidth: number,
  mapHeight: number,
  cellSize: number = 100
) {
  // Create grid container
  const gridCols = Math.ceil(Math.sqrt(numChannels));
  const gridRows = Math.ceil(numChannels / gridCols);
  
  // Clear container
  containerElement.innerHTML = '';
  
  // Create grid wrapper
  const wrapper = document.createElement('div');
  wrapper.style.display = 'grid';
  wrapper.style.gridTemplateColumns = `repeat(${gridCols}, ${cellSize}px)`;
  wrapper.style.gap = '8px';
  wrapper.style.padding = '16px';
  
  // Render each channel
  for (let ch = 0; ch < numChannels; ch++) {
    const canvas = document.createElement('canvas');
    canvas.width = cellSize;
    canvas.height = cellSize;
    canvas.style.border = '1px solid #ddd';
    
    // Render channel
    await renderFeatureMap(canvas, tensor, ch, mapWidth, mapHeight, viridisColor);
    
    // Add label
    const label = document.createElement('div');
    label.textContent = `Ch ${ch}`;
    label.style.fontSize = '12px';
    label.style.textAlign = 'center';
    label.style.marginTop = '4px';
    
    const cell = document.createElement('div');
    cell.appendChild(canvas);
    cell.appendChild(label);
    
    wrapper.appendChild(cell);
  }
  
  containerElement.appendChild(wrapper);
}
```

### Step 6: React Hook - Put It All Together

```typescript
import { useEffect, useRef } from 'react';
import * as tf from '@tensorflow/tfjs';

interface FeatureMapDisplayProps {
  activation: tf.Tensor4D | null;
  numChannels: number;
  layerName: string;
}

export function FeatureMapDisplay({
  activation,
  numChannels,
  layerName
}: FeatureMapDisplayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (!activation || !containerRef.current) return;
    
    (async () => {
      try {
        // Get shape from tensor
        const shape = activation.shape as [number, number, number, number];
        const [_, height, width, channels] = shape;
        
        // Render grid
        await renderFeatureMapGrid(
          containerRef.current!,
          activation,
          Math.min(channels, numChannels),
          width,
          height,
          100 // cell size in pixels
        );
      } catch (error) {
        console.error('Failed to render feature maps:', error);
      }
    })();
    
    // Cleanup (important!)
    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [activation, numChannels]);
  
  return (
    <div>
      <h3>{layerName}</h3>
      <div ref={containerRef} style={{ minHeight: '200px' }} />
    </div>
  );
}
```

---

## Integration with Full Inference

### Complete Example: Draw → Predict → Visualize

```typescript
'use client';

import { useState, useRef, useEffect } from 'react';
import * as tf from '@tensorflow/tfjs';
import { FeatureMapDisplay } from '@/components/FeatureMapDisplay';

export default function CNNVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pixels, setPixels] = useState(new Float32Array(28 * 28));
  const [epoch, setEpoch] = useState(0);
  const [activations, setActivations] = useState<{
    conv1: tf.Tensor4D | null;
    conv2: tf.Tensor4D | null;
    output: Float32Array | null;
  }>({ conv1: null, conv2: null, output: null });
  
  // Capture intermediate activations
  useEffect(() => {
    (async () => {
      try {
        // Load model
        const model = await tf.loadLayersModel(`/models/epoch_${epoch}/model.json`);
        
        // Create intermediate model: input → conv layer 1 output
        const conv1Model = tf.model({
          inputs: model.inputs,
          outputs: model.getLayer('max_pooling2d')!.output
        });
        
        // Create intermediate model: input → conv layer 2 output
        const conv2Model = tf.model({
          inputs: model.inputs,
          outputs: model.getLayer('max_pooling2d_1')!.output
        });
        
        // Prepare input
        const input = tf.tensor4d(pixels, [1, 28, 28, 1]);
        
        // Run predictions
        const conv1Out = conv1Model.predict(input) as tf.Tensor4D;
        const conv2Out = conv2Model.predict(input) as tf.Tensor4D;
        const output = model.predict(input) as tf.Tensor;
        
        // Extract final predictions
        const outputData = await output.data();
        
        setActivations({
          conv1: conv1Out,
          conv2: conv2Out,
          output: new Float32Array(outputData)
        });
        
        // Cleanup
        tf.dispose([
          input, output, conv1Model, conv2Model, model
        ]);
      } catch (error) {
        console.error('Inference error:', error);
      }
    })();
  }, [pixels, epoch]);
  
  // Drawing handler
  const handleDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * 28);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * 28);
    
    if (x < 0 || x >= 28 || y < 0 || y >= 28) return;
    
    const newPixels = new Float32Array(pixels);
    newPixels[y * 28 + x] = Math.min(1, newPixels[y * 28 + x] + 0.2);
    setPixels(newPixels);
  };
  
  return (
    <div className="p-8">
      <h1 className="text-4xl font-bold mb-4">CNN Feature Visualization</h1>
      
      <div className="grid grid-cols-3 gap-8 mb-8">
        {/* Drawing */}
        <div>
          <canvas
            ref={canvasRef}
            width={280}
            height={280}
            onMouseMove={handleDraw}
            className="border-2 border-gray-300 bg-white"
          />
        </div>
        
        {/* Epoch Selector */}
        <div>
          <label>Epoch: {epoch}</label>
          <input
            type="range"
            min="0"
            max="44"
            value={epoch}
            onChange={(e) => setEpoch(parseInt(e.target.value))}
            className="w-full"
          />
        </div>
        
        {/* Output */}
        <div>
          <h3 className="font-bold">Predictions</h3>
          {activations.output && (
            <div className="space-y-1">
              {Array.from(activations.output).map((prob, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-6">{i}</span>
                  <div className="flex-1 bg-gray-200 h-4">
                    <div
                      className="bg-blue-500 h-full"
                      style={{ width: `${prob * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      
      {/* Feature Maps */}
      {activations.conv1 && (
        <FeatureMapDisplay
          activation={activations.conv1}
          numChannels={16}
          layerName="Conv Layer 1 (16 channels, 26×26)"
        />
      )}
      
      {activations.conv2 && (
        <FeatureMapDisplay
          activation={activations.conv2}
          numChannels={32}
          layerName="Conv Layer 2 (32 channels, 11×11)"
        />
      )}
    </div>
  );
}
```

---

## Performance Optimization

### Issue: Memory Grows Unbounded

**Problem:** Each inference creates new tensors that aren't freed.

**Solution:** Properly dispose tensors

```typescript
✅ GOOD:
const input = tf.tensor4d(...);
const output = model.predict(input);
const data = await output.data();
tf.dispose([input, output]); // Free memory

❌ BAD:
const output = model.predict(tf.tensor4d(...));
// Tensors leak! Memory grows!
```

### Issue: Rendering is Slow

**Problem:** Creating ImageData and putImageData on main thread blocks UI.

**Solution:** Use OffscreenCanvas + Worker

```typescript
// featureMapWorker.ts
self.onmessage = (event) => {
  const { data, width, height, colorMapFn } = event.data;
  
  // Do all expensive work in worker
  const normalized = normalizeData(data);
  const imageData = createImageData(normalized, width, height, colorMapFn);
  
  self.postMessage({ imageData });
};

// Main thread
const worker = new Worker('featureMapWorker.ts');
worker.postMessage({ data, width, height, colorMapFn });
worker.onmessage = (event) => {
  ctx.putImageData(event.data.imageData, 0, 0);
};
```

### Issue: Epoch Switching is Laggy

**Problem:** Loading new model is blocking.

**Solution:** Preload next/prev epochs in background

```typescript
useEffect(() => {
  // Preload adjacent epochs
  if (epoch > 0) {
    tf.loadLayersModel(`/models/epoch_${epoch - 1}/model.json`)
      .catch(() => {}); // Ignore errors, just cache
  }
  if (epoch < 44) {
    tf.loadLayersModel(`/models/epoch_${epoch + 1}/model.json`)
      .catch(() => {});
  }
}, [epoch]);
```

---

## Color Map Comparison

| Colormap | Best For | Range | Comments |
|----------|----------|-------|----------|
| **Viridis** | General scientific viz | 0 (dark) → 1 (bright) | Perceptually uniform, colorblind-friendly |
| **Jet** | Traditional ML papers | 0 (blue) → 0.5 (green) → 1 (red) | Familiar but not perceptually uniform |
| **Hot** | High contrast | 0 (black) → 1 (white) | Good for highlighting active regions |
| **Gray** | Simple | 0 (black) → 1 (white) | Minimal visual distraction |
| **Cool-Warm** | Positive/negative | -1 (cool) → 0 (gray) → +1 (warm) | Show weight signs directly |

---

## Testing Checklist

- [ ] Single channel renders without artifacts
- [ ] All 16 channels render for Conv1 layer
- [ ] All 32 channels render for Conv2 layer
- [ ] Colors match chosen colormap
- [ ] No memory leaks after 100 inferences
- [ ] Rendering completes <500ms per frame
- [ ] Works on mobile (canvas scaling)
- [ ] Works after epoch slider change
- [ ] Grid layout responsive to container size

---

## References

- TensorFlow.js Tensor Operations: https://js.tensorflow.org/api/latest/
- Canvas ImageData: https://developer.mozilla.org/en-US/docs/Web/API/ImageData
- Viridis Colormap: https://github.com/d3/d3-scale#viridis
- Web Workers: https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API

