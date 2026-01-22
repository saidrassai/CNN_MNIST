# 📂 Complete Project Structure

```
cnn-mnist-visualizer/
│
├── 📄 Configuration Files (9 files)
│   ├── package.json                    # Dependencies & npm scripts
│   ├── package-lock.json              # Locked dependency versions
│   ├── tsconfig.json                  # TypeScript configuration
│   ├── next.config.js                 # Next.js optimization
│   ├── tailwind.config.ts             # Tailwind CSS configuration
│   ├── postcss.config.js              # PostCSS configuration
│   ├── vercel.json                    # Vercel deployment config
│   └── .env.local.example             # Environment variables template
│   └── .gitignore                     # Git ignore patterns
│
├── 📚 Documentation (4 files)
│   ├── README.md                      # Project overview & features
│   ├── SETUP.md                       # Installation & setup guide
│   ├── QUICK_START.md                 # 5-minute quick reference
│   ├── PROJECT_COMPLETION_REPORT.md  # Implementation status
│   └── STRUCTURE.md                   # This file
│
├── 🎨 App Directory (Main Application)
│   ├── layout.tsx                     # Root layout wrapper
│   ├── page.tsx                       # Home page (/)
│   ├── providers.tsx                  # App providers & context
│   ├── metadata.ts                    # Shared metadata utilities
│   │
│   ├── 📁 components/                 # React components
│   │   ├── 📁 Canvas/
│   │   │   └── DigitCanvas.tsx       # 28×28 MNIST drawing canvas
│   │   │
│   │   ├── 📁 Timeline/
│   │   │   └── TimelineSlider.tsx    # Epoch timeline with playback
│   │   │
│   │   ├── 📁 Visualizer/
│   │   │   └── FeatureMapDisplay.tsx # Feature map heatmap renderer
│   │   │
│   │   └── 📁 Metrics/
│   │       ├── NetworkInfo.tsx       # Architecture summary
│   │       └── PredictionChart.tsx   # Output probability bar chart
│   │
│   ├── 📁 styles/
│   │   └── globals.css               # Global styles & Tailwind imports
│   │
│   ├── 📁 visualizer/
│   │   └── page.tsx                  # Visualizer page (/visualizer)
│   │
│   └── 📁 lib/ ← Utility layer
│       ├── 📁 tf/                    # TensorFlow.js utilities
│       │   ├── modelLoader.ts        # Model loading & caching
│       │   └── inference.ts          # Inference & activation capture
│       │
│       ├── 📁 visualization/         # Canvas rendering
│       │   ├── colorMaps.ts          # Viridis, Hot, Jet colormaps
│       │   └── featureMapRenderer.ts # Heatmap rendering functions
│       │
│       └── 📁 hooks/                 # Custom React hooks
│           └── index.ts              # useModelLoader, useCanvasDrawing, etc.
│
├── 📦 types/                          # TypeScript definitions
│   ├── model.ts                       # CNN model types (10 interfaces)
│   │   ├── WeightInfo
│   │   ├── CNNModelMetadata
│   │   ├── LayerConfig
│   │   ├── TimelineEntry
│   │   ├── ActivationData
│   │   ├── LoadedModel
│   │   ├── LayerInfo
│   │   └── NetworkSummary
│   │
│   └── visualization.ts               # Visualization types (5 interfaces)
│       ├── FeatureMapRendererOptions
│       ├── RGB
│       ├── ColorMap
│       ├── HeatmapData
│       └── NeuronDetailPayload
│
├── 🌐 public/                         # Static assets & models
│   ├── 📁 models/                     # ← ADD 45 EPOCHS HERE
│   │   ├── epoch_0/
│   │   │   ├── model.json
│   │   │   └── weights.bin
│   │   ├── epoch_1/
│   │   ├── ...
│   │   ├── epoch_43/
│   │   └── epoch_44/
│   │
│   ├── favicon.ico                    # Favicon
│   └── metadata.json                  # Model metadata & architecture
│
├── 🛠️ Scripts
│   └── copy-models.sh                 # Script to copy models from MNIST-CNN
│
└── 📋 Development Files
    ├── node_modules/                  # Dependencies (git ignored)
    ├── .next/                         # Build output (git ignored)
    └── .git/                          # Git repository (git ignored)
```

## 📊 File Count Summary

| Category | Count | Files |
|----------|-------|-------|
| Configuration | 9 | JSON, JS, TS, Shell |
| Documentation | 4 | Markdown |
| Components | 5 | React (TSX) |
| Pages | 2 | Next.js App Router |
| Utilities | 7 | TypeScript |
| Custom Hooks | 1 | TypeScript |
| Type Definitions | 2 | TypeScript (interfaces) |
| Styles | 1 | CSS |
| Static Assets | 1 | JSON |
| **Total** | **32** | **Production code** |

## 🎯 Component Architecture

```
HomePage (/page.tsx)
  └── Feature Cards
  └── Launch Button → /visualizer

VisualizerPage (/visualizer/page.tsx)
  ├── Header
  ├── TimelineSlider
  │   ├── Play/Pause Button
  │   ├── Range Slider
  │   └── Stats Display
  ├── Left Column
  │   ├── DigitCanvas
  │   │   ├── Canvas Element (28×28 pixels, 224×224 display)
  │   │   └── Clear Button
  │   └── NetworkInfo
  │       ├── Model Summary
  │       ├── Layer Details Table
  │       └── Tips
  └── Right Column
      ├── FeatureMapDisplay
      │   └── Canvas (Feature Map Heatmap)
      └── PredictionChart
          ├── Bar Chart Canvas
          ├── Prediction Number
          └── Confidence %
```

## 🔌 Hooks Flow

```
App
├── useModelLoader (epoch)
│   ├── Loads model from /models/epoch_*/
│   ├── Caches last 3 models
│   └── Preloads adjacent epochs
│
├── useCanvasDrawing (canvasRef)
│   ├── handleMouseDown
│   ├── handleMouseMove
│   ├── handleMouseUp
│   └── clearCanvas
│
├── useCanvasPixels (canvasRef)
│   └── getPixels() → Float32Array
│
└── useTimeline (maxEpochs)
    ├── currentEpoch state
    ├── isAutoPlay state
    └── Auto-advance on interval
```

## 📈 Data Flow

```
User draws digit
    ↓
Canvas element captures strokes
    ↓
useCanvasPixels extracts pixel data
    ↓
runInferenceWithActivations processes
    ↓
Outputs:
    ├── Predictions (10 values)
    ├── Conv1 activations (26×26×16)
    ├── Pool1 activations (13×13×16)
    ├── Conv2 activations (11×11×32)
    ├── Pool2 activations (5×5×32)
    ├── Dense activations (64 values)
    └── Output activations (10 values)
    ↓
Rendered as:
    ├── Heatmaps (feature maps)
    ├── Bar chart (predictions)
    └── Network stats
```

## 🚀 Deployment Architecture

```
Local Development
├── npm run dev
├── localhost:3000
└── Hot reload enabled

Production Build
├── npm run build
├── .next/ directory
└── Optimized bundles

Vercel Deployment
├── git push
├── Automatic build
├── CDN distribution
└── https://[project].vercel.app
```

## 🔐 TypeScript Types

```
Model Types (types/model.ts)
├── WeightInfo
├── CNNModelMetadata
│   ├── Format
│   ├── GeneratedBy
│   └── ConvertedBy
├── LayerConfig
├── TimelineEntry
├── ActivationData (Conv1, Pool1, Conv2, Pool2, Dense, Output)
├── LoadedModel
├── LayerInfo
└── NetworkSummary

Visualization Types (types/visualization.ts)
├── FeatureMapRendererOptions
├── RGB { r, g, b }
├── ColorMap (value: number) => RGB
├── HeatmapData { data, min, max }
└── NeuronDetailPayload
```

## 📦 Dependencies Tree

```
Next.js 15
├── React 18
├── React DOM 18
└── TypeScript 5.3

TensorFlow.js 4.20
├── TensorFlow.js Core 4.20
└── WebGL Backend (automatic)

Styling
├── Tailwind CSS 3.4
├── PostCSS 8.4
└── Autoprefixer 10.4

Optional (Future)
└── Three.js r128 (3D visualization)
```

## 🎨 Style System

```
Tailwind CSS Configuration
├── Extended Colors
│   └── Slate palette
├── Dark mode (default)
├── Global CSS (globals.css)
│   ├── Canvas styling
│   ├── Scrollbar styling
│   ├── Animations (@keyframes)
│   ├── Custom utilities
│   └── Accessibility (focus-visible)
└── Component-level Tailwind classes
```

## 📱 Responsive Breakpoints

```
Mobile First (Tailwind defaults)
├── sm: 640px
├── md: 768px (Timeline two-column → three-column)
├── lg: 1024px (Full visualizer layout)
└── xl: 1280px (Wide displays)
```

## 🔄 State Management

```
Local Component State (React Hooks)
├── Drawing canvas (useRef)
├── Current epoch (useState)
├── Is playing (useState)
├── Is loading (useState)
└── Predictions (useState)

Models in Memory
├── Last 3 epochs cached
├── Managed by useModelLoader
└── Auto-disposed when replaced
```

## ⚡ Performance Optimizations

```
Next.js
├── Image optimization
├── Code splitting
└── Automatic static optimization

React
├── Memoization for expensive renders
├── useCallback for event handlers
└── useRef for DOM access

TensorFlow.js
├── tf.tidy() for tensor cleanup
├── Model caching (last 3)
└── Preloading adjacent epochs

Tailwind CSS
├── Purged unused styles
└── Just-in-time mode

Vercel
├── CDN distribution
├── Edge functions (optional)
└── Automatic GZIP compression
```

## 🗂️ Folder Naming Convention

```
- Directories: lowercase
- Components: PascalCase (DigitCanvas, TimelineSlider)
- Utilities: camelCase (modelLoader, featureMapRenderer)
- Hooks: camelCase starting with "use" (useModelLoader)
- Types: PascalCase (ActivationData, CNNModelMetadata)
- Constants: UPPER_SNAKE_CASE (if any)
```

## 📝 File Naming Convention

```
TypeScript components: *.tsx
TypeScript utilities: *.ts
Styles: *.css
Configuration: *.js, *.json, *.ts
Documentation: *.md
Scripts: *.sh
```

---

**Total Lines of Code (estimates):**
- Components: ~800 LOC
- Utilities: ~1,200 LOC
- Types: ~300 LOC
- Configuration: ~400 LOC
- **Total: ~2,700 LOC**

**Memory Footprint (development):**
- Node modules: ~500 MB
- Build output (.next): ~100 MB
- Models (45 epochs): ~360 MB
- **Total: ~1 GB**

---

**Last Updated:** 2024  
**Status:** Complete and ready for phase 2 development
