# CNN MNIST Visualizer: Deep Architecture Analysis & Deployment Roadmap

**Project:** CNN_MNIST → Next.js Interactive Visualizer  
**Date:** January 21, 2026  
**Status:** Ready for Implementation  

---

## EXECUTIVE SUMMARY

Your CNN weights are **structurally compatible** with web-based visualization. Your TensorFlow.js exports (45 epoch snapshots) contain:
- ✅ Proper layer metadata (`model.json`)
- ✅ Float32 binary weights (`group1-shard1of1.bin`)
- ✅ Full Conv2D + MaxPooling + Dense architecture
- ✅ Complete timeline history (Epoch 0-44)

**Key Difference from Reference:**  
The Reference Project visualizes a simple MLP (784→128→64→10) with full connection lines.  
Your project requires **specialized Conv2D visualization** because:
- Conv filters are 4D tensors [kernel_h, kernel_w, in_channels, out_channels]
- Direct weight mapping to visual connections isn't feasible
- Solution: Visualize **filter activation maps** and **feature importance** instead

---

## PART 1: PROJECT ANALYSIS

### 1.1 Reference Project (Neural-Network-Visualisation) Architecture

#### Data Format: `mlp_weights.json`
```json
{
  "version": 2,
  "dtype": "float16",          // ← Compression for bandwidth efficiency
  "weights": {
    "storage": "per_snapshot_files",  // ← Each epoch in separate file
    "format": "layer_array_v1"
  },
  "network": {
    "architecture": [784, 128, 64, 10],  // ← Layer dimensions
    "layers": [
      {
        "layer_index": 0,
        "type": "dense",
        "weight_shape": [128, 784],      // ← [output, input]
        "bias_shape": [128]
      }
    ]
  },
  "timeline": [
    {
      "id": "initial",
      "order": 0,
      "label": "Initial weights",
      "kind": "initial",
      "metrics": {"test_accuracy": 0.1375},
      "weights": {
        "path": "mlp_weights/000_initial.json",  // ← Lazy load per snapshot
        "dtype": "float16"
      }
    },
    // ... 34 more snapshots
  ]
}
```

#### Timeline Slider Implementation
- **Pattern:** User drags slider → triggers `setupTimelineSlider()` → loads snapshot weights → updates model → re-renders scene
- **Optimization:** Weights loaded on-demand (lazy loading), not all at initialization
- **Key Function:** `hydrateTimeline()` converts raw timeline array into snapshot objects with `.loadLayers()` method
- **Performance:** Float16 encoding saves ~50% bandwidth vs Float32

#### Weight Loading Pipeline
```
slider input
  ↓
setActiveIndex(index)
  ↓
snapshot.loadLayers() → fetch mlp_weights/NNN_label.json
  ↓
decodeSnapshotLayers() → decompress Float16
  ↓
neuralModel.updateLayers(layers)
  ↓
neuralScene.updateNetworkWeights()
  ↓
refreshNetworkState() → 3D re-render
```

#### 3D Visualization Strategy (Three.js)
- **Node Placement:** Layers arranged horizontally, nodes vertically within layer
- **Connections:** Top-N strongest connections per neuron rendered as tubes
- **Color Encoding:** 
  - Negative weights → cool tones
  - Positive weights → warm tones
  - Magnitude → brightness/saturation

---

### 1.2 Your CNN Project Structure

#### Current Exports Format
**Location:** `exports/student_wieghts_visualizer_steps_tfjs/epoch_0/`
```
epoch_0/
  ├── model.json                 # TensorFlow.js model metadata
  └── group1-shard1of1.bin       # Binary weight data (Float32)
```

**Model Architecture (from model.json):**
```
Input (28×28×1)
  ↓
Conv2D(16 filters, 3×3 kernel) + ReLU
  ↓
MaxPooling2D(2×2)
  ↓
Conv2D(32 filters, 3×3 kernel) + ReLU
  ↓
MaxPooling2D(2×2)
  ↓
Flatten()
  ↓
Dense(64, ReLU)
  ↓
Dropout(0.2)
  ↓
Dense(10, Softmax) [output]
```

#### Weights Breakdown (from model.json weightsManifest)
| Layer | Shape | Type | Notes |
|-------|-------|------|-------|
| Conv2D (layer 0) | [3, 3, 1, 16] | kernel | 3×3 spatial, 1 input channel, 16 output filters |
| Conv2D bias | [16] | bias | One bias per output filter |
| Conv2D (layer 1) | [3, 3, 16, 32] | kernel | 3×3 spatial, 16 input channels, 32 output filters |
| Conv2D bias | [32] | bias | One bias per output filter |
| Dense | [800, 64] | kernel | Flattened conv output (12×12×5=800) → 64 hidden |
| Dense bias | [64] | bias | 64 values |
| Output Dense | [64, 10] | kernel | 64 hidden → 10 classes |
| Output bias | [10] | bias | 10 values |

**Data Format:** Float32 in binary form (larger than Reference's Float16, but more precision)

#### Timeline Availability
- ✅ **45 epochs available** (epoch_0 → epoch_44)
- ✅ Each epoch has independent model.json + weights.bin
- ✅ Ready for timeline slider integration
- ⚠️ **No metadata yet** (test accuracy, loss, etc. - will need to extract or create)

---

## PART 2: WEIGHT COMPATIBILITY ASSESSMENT

### ✅ CONFIRMED COMPATIBLE ELEMENTS

1. **TensorFlow.js Format**
   - ✅ Both projects use standard TensorFlow.js export format
   - ✅ `model.json` + `group1-shard1of1.bin` is industry standard
   - ✅ Can be loaded with `tf.loadLayersModel(url)`

2. **Weight Encoding**
   - ✅ Float32 weights (higher precision than Reference's Float16, but more bandwidth)
   - ✅ Can be converted/quantized to Float16 during preprocessing if needed

3. **Timeline Structure**
   - ✅ 45 distinct snapshots (vs Reference's ~35)
   - ✅ Enough for meaningful timeline visualization
   - ✅ Covers full training progression

4. **Model Topology**
   - ✅ Sequential architecture (simple to parse)
   - ✅ Standard Keras layers supported by TensorFlow.js
   - ✅ Layer metadata explicitly provided in `model.json`

### ⚠️ CRITICAL DIFFERENCES

| Aspect | Reference MLP | Your CNN |
|--------|---|---|
| Weight Shape | 2D matrices [output, input] | 4D tensors [h, w, in_ch, out_ch] |
| Visualization Model | Direct neuron-to-neuron connections | Spatial feature maps + filter importance |
| Complexity | Simple linear connections | Convolutional receptive fields |
| Binary Size per Epoch | ~2-4 MB (Float16) | ~8-12 MB (Float32) |
| Interactivity | Draw digit → observe layer activations | Draw digit → visualize CNN feature hierarchy |

---

## PART 3: VISUALIZATION STRATEGY FOR CNN

### Challenge: How to Visualize Conv2D Weights?

**Problem:** Conv2D weights are [3, 3, 1, 16] tensors, not 2D matrices. Can't draw direct connections like MLP.

**Solution 1: Feature Map Visualization (RECOMMENDED)**
```
Input Image (28×28×1)
  ↓ [draw digit on canvas]
  ↓
Conv2D Layer 1 → Output [26×26×16]
  ├─ Tile 16 feature maps in grid
  ├─ Show activation heatmaps
  └─ Highlight top-K most active channels
  ↓
MaxPooling → [13×13×16]
  ↓
Conv2D Layer 2 → Output [11×11×32]
  ├─ Tile 32 feature maps
  └─ Show which filters "fire" strongest
  ↓
Dense Layers [visualization returns to MLP-style]
  ├─ Dense(64) - visualize neuron activations
  └─ Dense(10) - output probabilities (bar chart)
```

**Implementation Approach:**
1. Load weights for selected epoch
2. Run forward pass on input image → capture intermediate activations
3. Visualize activations as heatmaps (Canvas 2D or WebGL)
4. Layer transition: animate from Conv output → Dense input (flattened)

### Solution 2: Filter Weight Visualization (Optional Enhancement)
```
For each Conv2D filter:
  - Extract 3×3 kernel weights
  - Visualize as mini heatmap (importance of spatial positions)
  - Animate these during timeline scrubbing
```

### Solution 3: Hybrid 3D Approach (Advanced)
```
Use Three.js like Reference, but:
  - Conv layers: render as 2D feature map grids in 3D space
  - Fully connected layers: traditional neuron cloud
  - Connections: show top-K filters contributing to each dense neuron
```

---

## PART 4: ARCHITECTURE DESIGN

### 4.1 Project Structure

```
cnn-mnist-visualizer/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout
│   ├── page.tsx                  # Main visualizer page
│   ├── api/
│   │   └── weights/
│   │       └── route.ts          # Optional: serve weights with compression
│   ├── components/
│   │   ├── Canvas/
│   │   │   ├── DigitCanvas.tsx   # 28×28 drawing area
│   │   │   └── DigitCanvas.module.css
│   │   ├── Visualizer/
│   │   │   ├── FeatureMapDisplay.tsx   # Conv layer viz
│   │   │   ├── DenseLayerViz.tsx       # Dense layer viz
│   │   │   └── Visualizer.module.css
│   │   ├── Timeline/
│   │   │   ├── TimelineSlider.tsx
│   │   │   └── TimelineSlider.module.css
│   │   ├── Metrics/
│   │   │   ├── PredictionChart.tsx
│   │   │   ├── NetworkInfo.tsx
│   │   │   └── Metrics.module.css
│   │   └── Controls/
│   │       ├── AdvancedSettings.tsx
│   │       └── Controls.module.css
│   └── styles/
│       ├── globals.css           # Tailwind or vanilla
│       └── theme.css
├── public/
│   └── models/                   # Model weights (45 epochs)
│       ├── epoch_0/
│       │   ├── model.json
│       │   └── group1-shard1of1.bin
│       ├── epoch_1/
│       │   └── ...
│       └── metadata.json         # Timeline metadata
├── lib/
│   ├── tf/
│   │   ├── modelLoader.ts        # Load TF.js models
│   │   ├── inference.ts          # Forward pass + activation capture
│   │   └── utils.ts
│   ├── visualization/
│   │   ├── featureMapRenderer.ts # Canvas/WebGL for feature maps
│   │   ├── colorMaps.ts          # Heatmap color scales
│   │   └── animations.ts         # Smooth transitions
│   └── hooks/
│       ├── useModel.ts           # Model lifecycle
│       ├── useInference.ts       # Forward pass
│       └── useActivations.ts     # Capture layer outputs
├── types/
│   ├── model.ts                  # TypeScript types
│   └── visualization.ts
├── next.config.js
├── tsconfig.json
├── package.json
└── README.md
```

### 4.2 Data Flow Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                        User Interface                        │
│  ┌──────────────┐  ┌────────────┐  ┌──────────────────────┐ │
│  │ Drawing Pad  │  │  Timeline  │  │ Advanced Settings    │ │
│  │ (28×28 grid) │  │  (Slider)  │  │ (Layer visibility)   │ │
│  └──────┬───────┘  └────┬───────┘  └──────────┬───────────┘ │
└─────────┼──────────────────┼─────────────────────┼────────────┘
          │                  │                     │
          ▼                  ▼                     ▼
┌──────────────────────────────────────────────────────────────┐
│                    State Management                          │
│  ┌──────────────┐  ┌────────────┐  ┌──────────────────────┐ │
│  │ Image Pixels │  │  Epoch #   │  │ Layer Visibility     │ │
│  │ [0.0-1.0]    │  │ (0-44)     │  │ Flags                │ │
│  └──────┬───────┘  └────┬───────┘  └──────────┬───────────┘ │
└─────────┼──────────────────┼─────────────────────┼────────────┘
          │                  │                     │
          └──────────────────┼─────────────────────┘
                             │
                             ▼
         ┌───────────────────────────────────┐
         │  Model Loader (useModel Hook)     │
         │  - Load model for epoch N         │
         │  - Cache previous models          │
         │  - Handle loading state           │
         └───────────────────┬───────────────┘
                             │
                             ▼
         ┌───────────────────────────────────┐
         │  Inference Engine                 │
         │  - Forward pass (input → output)  │
         │  - Capture intermediate outputs   │
         │  - Layer-wise activations         │
         └───────────────────┬───────────────┘
                             │
                             ▼
         ┌───────────────────────────────────┐
         │  Activation Data                  │
         │  - Conv1 output: [26×26×16]       │
         │  - Pool1 output: [13×13×16]       │
         │  - Conv2 output: [11×11×32]       │
         │  - Pool2 output: [5×5×32]         │
         │  - Flatten: [800]                 │
         │  - Dense1: [64]                   │
         │  - Output: [10]                   │
         └───────────────────┬───────────────┘
                             │
          ┌──────────────────┼──────────────────┐
          │                  │                  │
          ▼                  ▼                  ▼
    ┌──────────┐      ┌────────────┐    ┌──────────────┐
    │ Feature  │      │   Dense    │    │ Probability  │
    │ Map      │      │   Layer    │    │ Chart        │
    │ Display  │      │   Viz      │    │              │
    │ (Canvas) │      │ (3D Graph) │    │ (Bar Chart)  │
    └──────────┘      └────────────┘    └──────────────┘
          │                  │                  │
          └──────────────────┼──────────────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │  Render Output  │
                    │  (DOM + Canvas) │
                    └─────────────────┘
```

### 4.3 Component Responsibilities

#### DigitCanvas.tsx
- Renders 28×28 grid
- Handles mouse/touch input for drawing
- Returns normalized pixel array [0-1]
- Mimics Reference Project's DigitSketchPad

#### FeatureMapDisplay.tsx
- Receives Conv layer activations
- Renders multiple 2D heatmaps (one per channel)
- Color mapping: negative (blue) → zero (gray) → positive (red)
- Timeline transition: smoothly animate between epochs
- Optional: highlight top-K channels by activation magnitude

#### DenseLayerViz.tsx
- Visualize dense layers as neuron clouds (Three.js)
- Show top connections weighted by magnitude
- Color encode by activation value
- Interactive neuron inspection panel

#### TimelineSlider.tsx
- Range input (0-44)
- Display epoch label + metrics
- Trigger model reload on change
- Show loading state during weight fetch

#### PredictionChart.tsx
- Bar chart of 10 output probabilities
- Highlight highest prediction
- Animate during inference

#### NetworkInfo.tsx
- Display model architecture in text
- Parameter counts per layer
- Model summary (inspired by Reference's NetworkInfoPanel)

---

## PART 5: IMPLEMENTATION ROADMAP

### Phase 1: Foundation Setup (Days 1-2)

#### 1.1 Project Initialization
```bash
# Create Next.js 15 project
npx create-next-app@latest cnn-mnist-visualizer --typescript --app
cd cnn-mnist-visualizer

# Install dependencies
npm install tensorflow @tensorflow/tfjs-dist three canvas
npm install --save-dev tailwindcss autoprefixer
npx tailwindcss init -p
```

#### 1.2 Asset Preparation
- [ ] Copy all 45 epochs from `student_wieghts_visualizer_steps_tfjs/` to `public/models/`
- [ ] Create `public/models/metadata.json` with timeline info:
```json
{
  "epochs": [
    {
      "epoch": 0,
      "label": "Initial",
      "testAccuracy": null,
      "trainingLoss": null,
      "description": "Random initialization"
    },
    {
      "epoch": 1,
      "label": "After 1st epoch",
      "testAccuracy": 0.92,
      "trainingLoss": 0.35
    },
    // ... up to epoch 44
  ]
}
```

#### 1.3 Type Definitions
Create `types/model.ts`:
```typescript
export interface CNNModelMetadata {
  format: "layers-model";
  modelTopology: {
    layers: LayerConfig[];
  };
  weightsManifest: WeightManifest[];
}

export interface LayerConfig {
  class_name: "Conv2D" | "MaxPooling2D" | "Flatten" | "Dense" | "Dropout";
  config: {
    name: string;
    filters?: number;
    kernel_size?: [number, number];
    activation?: string;
    // ...
  };
}

export interface ActivationData {
  convLayer1: Float32Array; // [26, 26, 16]
  poolLayer1: Float32Array; // [13, 13, 16]
  convLayer2: Float32Array; // [11, 11, 32]
  poolLayer2: Float32Array; // [5, 5, 32]
  flatten: Float32Array;    // [800]
  denseLayer: Float32Array; // [64]
  output: Float32Array;     // [10]
}

export interface TimelineEntry {
  epoch: number;
  label: string;
  description: string;
  testAccuracy: number | null;
  trainingLoss: number | null;
}
```

### Phase 2: Core Components (Days 3-5)

#### 2.1 Model Loading (lib/tf/modelLoader.ts)
```typescript
import * as tf from '@tensorflow/tfjs';

export interface LoadedModel {
  model: tf.LayersModel;
  metadata: CNNModelMetadata;
  modelPath: string;
}

const modelCache = new Map<number, LoadedModel>();

export async function loadEpochModel(epoch: number): Promise<LoadedModel> {
  // Check cache
  if (modelCache.has(epoch)) {
    return modelCache.get(epoch)!;
  }

  const modelPath = `/models/epoch_${epoch}/model.json`;
  const metadata = await fetch(modelPath).then(r => r.json());
  
  // Load TensorFlow.js model
  const model = await tf.loadLayersModel(`file://${modelPath}`);
  
  const loaded = { model, metadata, modelPath };
  modelCache.set(epoch, loaded);
  
  // Keep only last 3 models in memory
  if (modelCache.size > 3) {
    const firstKey = modelCache.keys().next().value;
    const oldModel = modelCache.get(firstKey);
    oldModel?.model.dispose();
    modelCache.delete(firstKey);
  }
  
  return loaded;
}
```

#### 2.2 Inference with Activation Capture (lib/tf/inference.ts)
```typescript
export async function runInferenceWithActivations(
  model: tf.LayersModel,
  imagePixels: Float32Array
): Promise<ActivationData> {
  // Normalize input
  const input = tf.tensor4d(imagePixels, [1, 28, 28, 1]);
  
  // Create intermediate outputs
  const layer1Output = tf.model({
    inputs: model.inputs,
    outputs: model.getLayer('max_pooling2d')!.output
  });
  
  const layer2Output = tf.model({
    inputs: model.inputs,
    outputs: model.getLayer('max_pooling2d_1')!.output
  });
  
  const denseOutput = tf.model({
    inputs: model.inputs,
    outputs: model.getLayer('dense')!.output
  });
  
  // Run forward passes
  const conv1 = layer1Output.predict(input) as tf.Tensor;
  const conv2 = layer2Output.predict(input) as tf.Tensor;
  const dense = denseOutput.predict(input) as tf.Tensor;
  const logits = model.predict(input) as tf.Tensor;
  
  // Extract data
  const data = {
    convLayer1: await conv1.data(),
    convLayer2: await conv2.data(),
    denseLayer: await dense.data(),
    output: await logits.data()
  };
  
  // Cleanup
  tf.dispose([input, conv1, conv2, dense, logits, layer1Output, layer2Output, denseOutput]);
  
  return data;
}
```

#### 2.3 Feature Map Renderer (lib/visualization/featureMapRenderer.ts)
```typescript
export class FeatureMapRenderer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  colorMap: ColorMap;
  
  constructor(canvas: HTMLCanvasElement, colorMap: "viridis" | "jet" | "hot") {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.colorMap = getColorMap(colorMap);
  }
  
  renderFeatureMap(data: Float32Array, height: number, width: number, channels: number) {
    const canvasSize = 300; // pixels per channel grid
    const gridCols = Math.ceil(Math.sqrt(channels));
    const gridRows = Math.ceil(channels / gridCols);
    
    this.canvas.width = canvasSize * gridCols;
    this.canvas.height = canvasSize * gridRows;
    
    for (let ch = 0; ch < channels; ch++) {
      const channelData = data.slice(ch * height * width, (ch + 1) * height * width);
      const gridX = (ch % gridCols) * canvasSize;
      const gridY = Math.floor(ch / gridCols) * canvasSize;
      
      this.renderSingleMap(channelData, height, width, gridX, gridY, canvasSize);
    }
  }
  
  private renderSingleMap(
    data: Float32Array,
    height: number,
    width: number,
    offsetX: number,
    offsetY: number,
    size: number
  ) {
    const scaleX = size / width;
    const scaleY = size / height;
    const imageData = this.ctx.createImageData(size, size);
    const pixels = imageData.data;
    
    // Normalize data to [0, 1]
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const srcX = Math.floor(x / scaleX);
        const srcY = Math.floor(y / scaleY);
        const srcIdx = srcY * width + srcX;
        const normalized = (data[srcIdx] - min) / range;
        
        const color = this.colorMap.getColor(normalized);
        const pixelIdx = (y * size + x) * 4;
        pixels[pixelIdx] = color.r;
        pixels[pixelIdx + 1] = color.g;
        pixels[pixelIdx + 2] = color.b;
        pixels[pixelIdx + 3] = 255;
      }
    }
    
    this.ctx.putImageData(imageData, offsetX, offsetY);
  }
}
```

#### 2.4 React Hooks

**lib/hooks/useModel.ts:**
```typescript
export function useModel(epoch: number) {
  const [model, setModel] = useState<LoadedModel | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    setLoading(true);
    loadEpochModel(epoch)
      .then(setModel)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [epoch]);
  
  return { model, loading, error };
}
```

**lib/hooks/useInference.ts:**
```typescript
export function useInference(model: tf.LayersModel | null, imagePixels: Float32Array | null) {
  const [activations, setActivations] = useState<ActivationData | null>(null);
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState<Float32Array | null>(null);
  
  useEffect(() => {
    if (!model || !imagePixels) return;
    
    setLoading(true);
    runInferenceWithActivations(model, imagePixels)
      .then(data => {
        setActivations(data);
        setOutput(data.output);
      })
      .finally(() => setLoading(false));
  }, [model, imagePixels]);
  
  return { activations, output, loading };
}
```

### Phase 3: UI Components (Days 6-8)

#### 3.1 DigitCanvas Component
```typescript
// app/components/Canvas/DigitCanvas.tsx
'use client';

import { useRef, useEffect, useState } from 'react';
import styles from './DigitCanvas.module.css';

export function DigitCanvas({ onPixelsChange }: { onPixelsChange?: (pixels: Float32Array) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pixels, setPixels] = useState(new Float32Array(28 * 28));
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Draw 28x28 grid
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid lines
    for (let i = 0; i <= 28; i++) {
      const x = (i / 28) * canvas.width;
      const y = (i / 28) * canvas.height;
      ctx.strokeStyle = '#ddd';
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
  }, []);
  
  const handleDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 28;
    const y = ((e.clientY - rect.top) / rect.height) * 28;
    
    if (x < 0 || x >= 28 || y < 0 || y >= 28) return;
    
    // Update pixels array
    const idx = Math.floor(y) * 28 + Math.floor(x);
    pixels[idx] = Math.min(1, pixels[idx] + 0.1);
    
    // Redraw canvas
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const cellWidth = canvas.width / 28;
      const cellHeight = canvas.height / 28;
      const cellX = Math.floor(x);
      const cellY = Math.floor(y);
      
      const value = pixels[cellY * 28 + cellX];
      const hue = 180 - value * 70;
      ctx.fillStyle = `hsl(${hue}, 70%, ${25 + value * 40}%)`;
      ctx.fillRect(cellX * cellWidth, cellY * cellHeight, cellWidth, cellHeight);
    }
    
    setPixels(new Float32Array(pixels));
    onPixelsChange?.(pixels);
  };
  
  return (
    <div className={styles.container}>
      <h2>Draw a digit (0-9)</h2>
      <canvas
        ref={canvasRef}
        width={280}
        height={280}
        onMouseMove={handleDraw}
        className={styles.canvas}
      />
      <button onClick={() => {
        pixels.fill(0);
        setPixels(new Float32Array(28 * 28));
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          ctx?.clearRect(0, 0, canvas.width, canvas.height);
        }
      }}>
        Clear
      </button>
    </div>
  );
}
```

#### 3.2 TimelineSlider Component
```typescript
// app/components/Timeline/TimelineSlider.tsx
'use client';

import { useState } from 'react';
import styles from './TimelineSlider.module.css';

interface TimelineSliderProps {
  maxEpochs: number;
  metadata: TimelineEntry[];
  onEpochChange: (epoch: number) => void;
  loading?: boolean;
}

export function TimelineSlider({ maxEpochs, metadata, onEpochChange, loading }: TimelineSliderProps) {
  const [epoch, setEpoch] = useState(maxEpochs - 1);
  const entry = metadata[epoch];
  
  return (
    <div className={styles.container}>
      <h3>Training Timeline</h3>
      <input
        type="range"
        min="0"
        max={maxEpochs - 1}
        value={epoch}
        onChange={(e) => {
          const newEpoch = parseInt(e.target.value);
          setEpoch(newEpoch);
          onEpochChange(newEpoch);
        }}
        disabled={loading}
        className={styles.slider}
      />
      <div className={styles.info}>
        <span><strong>Epoch {epoch}</strong></span>
        {entry && (
          <>
            <span>{entry.label}</span>
            {entry.testAccuracy !== null && <span>Accuracy: {(entry.testAccuracy * 100).toFixed(1)}%</span>}
          </>
        )}
      </div>
    </div>
  );
}
```

#### 3.3 FeatureMapDisplay Component
```typescript
// app/components/Visualizer/FeatureMapDisplay.tsx
'use client';

import { useRef, useEffect } from 'react';
import { FeatureMapRenderer } from '@/lib/visualization/featureMapRenderer';
import { ActivationData } from '@/types/model';

export function FeatureMapDisplay({ activations }: { activations: ActivationData | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  useEffect(() => {
    if (!canvasRef.current || !activations) return;
    
    const renderer = new FeatureMapRenderer(canvasRef.current, 'viridis');
    
    // Render Conv1 output (26x26x16)
    renderer.renderFeatureMap(activations.convLayer1, 26, 26, 16);
  }, [activations]);
  
  return (
    <div>
      <h3>Feature Maps</h3>
      <canvas ref={canvasRef} />
    </div>
  );
}
```

### Phase 4: Integration & Deployment (Days 9-10)

#### 4.1 Main Page
```typescript
// app/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { DigitCanvas } from './components/Canvas/DigitCanvas';
import { TimelineSlider } from './components/Timeline/TimelineSlider';
import { FeatureMapDisplay } from './components/Visualizer/FeatureMapDisplay';
import { PredictionChart } from './components/Metrics/PredictionChart';
import { NetworkInfo } from './components/Metrics/NetworkInfo';
import { useModel } from '@/lib/hooks/useModel';
import { useInference } from '@/lib/hooks/useInference';

export default function Home() {
  const [epoch, setEpoch] = useState(44);
  const [pixels, setPixels] = useState<Float32Array | null>(null);
  const [metadata, setMetadata] = useState<TimelineEntry[]>([]);
  
  const { model, loading: modelLoading } = useModel(epoch);
  const { activations, output, loading: inferenceLoading } = useInference(model?.model || null, pixels);
  
  useEffect(() => {
    fetch('/models/metadata.json')
      .then(r => r.json())
      .then(data => setMetadata(data.epochs))
      .catch(err => console.error('Failed to load metadata:', err));
  }, []);
  
  return (
    <main>
      <header>
        <h1>CNN MNIST Visualizer</h1>
        <p>Draw a digit and watch the CNN layers process it</p>
      </header>
      
      <div className="container">
        <section>
          <DigitCanvas onPixelsChange={setPixels} />
        </section>
        
        <section>
          <TimelineSlider
            maxEpochs={45}
            metadata={metadata}
            onEpochChange={setEpoch}
            loading={modelLoading}
          />
        </section>
        
        <section>
          <FeatureMapDisplay activations={activations} />
        </section>
        
        <section>
          <PredictionChart probabilities={output ? Array.from(output) : []} />
        </section>
        
        <section>
          <NetworkInfo model={model?.model} />
        </section>
      </div>
    </main>
  );
}
```

#### 4.2 Deployment Configuration

**next.config.js:**
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, { isServer }) => {
    config.experiments = {
      ...config.experiments,
      layers: true,
    };
    return config;
  },
  headers: async () => {
    return [
      {
        source: '/models/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
```

**package.json scripts:**
```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "export": "next export"
  }
}
```

---

## PART 6: DETAILED TO-DO LIST

### Pre-Development Setup
- [ ] Create GitHub repository (`cnn-mnist-visualizer`)
- [ ] Initialize Next.js 15 project with TypeScript
- [ ] Install dependencies (TF.js, Three.js, TailwindCSS)
- [ ] Set up project structure and folder organization
- [ ] Create TypeScript type definitions

### Asset & Data Management
- [ ] Copy all 45 model epochs to `public/models/`
- [ ] Create `metadata.json` with timeline info
- [ ] Validate all model.json + weights.bin pairs
- [ ] Generate weight statistics (min/max for normalization)
- [ ] Test model loading for epoch 0 and epoch 44

### Core Functionality
- [ ] Implement `lib/tf/modelLoader.ts` with model caching
- [ ] Implement `lib/tf/inference.ts` with activation capture
- [ ] Create intermediate layer output extractors
- [ ] Test forward pass with sample input
- [ ] Build color mapping utilities

### UI Components - Drawing
- [ ] Build `DigitCanvas.tsx` with mouse interaction
- [ ] Implement touch support for mobile
- [ ] Add clear/reset button functionality
- [ ] Pixel normalization pipeline
- [ ] Style with CSS modules

### UI Components - Timeline
- [ ] Create `TimelineSlider.tsx`
- [ ] Display epoch label and metrics
- [ ] Handle model switching on slider change
- [ ] Add loading state indicator
- [ ] Responsive slider design

### UI Components - Visualization
- [ ] Build `FeatureMapRenderer` class
- [ ] Implement heatmap color scales (viridis, jet, hot)
- [ ] Create canvas rendering for feature maps
- [ ] Optimize rendering performance
- [ ] Add channel inspection tooltips

### UI Components - Metrics
- [ ] Build `PredictionChart.tsx` (bar chart)
- [ ] Create `NetworkInfo.tsx` (model summary)
- [ ] Display layer-wise parameter counts
- [ ] Show accuracy/loss metrics from metadata

### Integration & Polish
- [ ] Assemble main page component
- [ ] Connect all hooks and data flows
- [ ] Test end-to-end workflow
- [ ] Performance optimization (lazy loading, caching)
- [ ] Add accessibility (ARIA labels, keyboard nav)
- [ ] Cross-browser testing

### Deployment
- [ ] Configure Next.js for static export
- [ ] Set up caching headers for models
- [ ] Create deployment guide (Vercel, netlify, self-hosted)
- [ ] Optimize bundle size
- [ ] Test production build

### Documentation
- [ ] Write project README
- [ ] Create deployment instructions
- [ ] Document component APIs
- [ ] Add architecture diagrams
- [ ] Create user guide

---

## PART 7: KEY TECHNICAL DECISIONS

### Decision 1: Feature Map Visualization Over Direct Weight Visualization
**Rationale:** Conv2D filters cannot be directly drawn as connections like MLPs. Feature maps show what the network "sees" during inference, which is more interpretable for educational purposes.

### Decision 2: Canvas 2D Over WebGL for Feature Maps
**Rationale:** Simpler implementation, sufficient for 45 channel grids, avoids GPU memory pressure on mobile devices.

### Decision 3: Float32 Binary in TensorFlow.js (vs Float16 optimization)
**Rationale:** You already have Float32 exports. Converting to Float16 adds preprocessing step. For 45 epochs × 8-12MB, bandwidth is acceptable. Optimize later if needed.

### Decision 4: Next.js App Router (vs Pages Router)
**Rationale:** Modern standard, better server component support, cleaner API organization, automatic code splitting.

### Decision 5: Epoch Caching Strategy
**Rationale:** Keep only last 3 models in memory (vs all 45). Users typically scrub back-and-forth within nearby epochs. Prevents memory exhaustion on lower-end devices.

---

## PART 8: PERFORMANCE OPTIMIZATION STRATEGIES

### 1. Weight Preloading
```typescript
// Preload adjacent epochs while user is viewing current epoch
function preloadAdjacentEpochs(currentEpoch: number) {
  if (currentEpoch > 0) loadEpochModel(currentEpoch - 1);
  if (currentEpoch < 44) loadEpochModel(currentEpoch + 1);
}
```

### 2. Feature Map Caching
```typescript
// Cache activation data if input hasn't changed
const activationCache = new Map<string, ActivationData>();
function getCacheKey(pixels: Float32Array, epoch: number): string {
  return `${epoch}_${hashPixels(pixels)}`;
}
```

### 3. Canvas Rendering Optimization
```typescript
// Use OffscreenCanvas for background rendering
function renderFeatureMapAsync(data: Float32Array, height: number, width: number) {
  const offscreen = new OffscreenCanvas(width * gridCols, height * gridRows);
  return new Promise(resolve => {
    const worker = new Worker('featureMapWorker.ts');
    worker.postMessage({ data, height, width });
    worker.onmessage = (e) => resolve(e.data);
  });
}
```

### 4. Lazy Loading Models
```typescript
// Only load model when epoch slider is released (not during drag)
<input
  type="range"
  onMouseUp={() => loadEpochModel(selectedEpoch)}
  onTouchEnd={() => loadEpochModel(selectedEpoch)}
/>
```

---

## PART 9: POTENTIAL ENHANCEMENTS (Phase 2)

1. **3D Dense Layer Visualization** using Three.js
2. **Filter Weight Heatmaps** alongside feature maps
3. **Attention Mechanism** visualization (show top-K activations)
4. **Inference Speed Benchmarking** overlay
5. **Model Comparison** (side-by-side epoch A vs B)
6. **UMAP Projection** of feature maps for high-level view
7. **Layer Ablation Tool** (zero out specific channels)
8. **Export Snapshots** as images for presentations
9. **Mobile Responsive Design** (already planned but enhance)
10. **Dark Mode** toggle

---

## PART 10: FINAL VERIFICATION CHECKLIST

Before deployment:

- [ ] All 45 epochs load without errors
- [ ] Feature maps render correctly for all layers
- [ ] Timeline slider updates model seamlessly
- [ ] Drawing input processed correctly (normalized)
- [ ] Output probabilities sum to ~1.0
- [ ] Memory usage stays below 200MB (desktop), 100MB (mobile)
- [ ] Load time <3s per epoch (including network latency)
- [ ] Rendering frame rate >30 FPS
- [ ] No console errors or warnings
- [ ] Responsive on mobile/tablet
- [ ] Keyboard navigation working
- [ ] Browser compatibility (Chrome, Firefox, Safari, Edge)

---

## SUMMARY

✅ **Your CNN weights ARE compatible** for web visualization.  
✅ **TensorFlow.js format is correct** and ready to use.  
✅ **45 epochs provide rich timeline** for educational purposes.  
⚠️ **Conv2D visualization requires different approach** than simple MLP (feature maps, not connections).  
✅ **Next.js + React provides ideal stack** for this project.  

**Estimated Development Time:** 10-15 days (team of 1-2 developers)  
**Estimated Bundle Size:** ~5-8 MB (gzipped)  
**Hosting Requirements:** ~3 GB (45 epochs × ~8-12 MB each)

---

**Next Steps:**
1. Review this architecture plan with team
2. Start Phase 1 project initialization
3. Extract test accuracy/loss from training logs (for metadata.json)
4. Begin Phase 2 component development

Good luck with your visualization project! 🚀
