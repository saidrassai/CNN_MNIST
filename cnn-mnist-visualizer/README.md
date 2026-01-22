# CNN MNIST Feature Visualization

Interactive web-based visualization of a CNN trained on MNIST, displaying feature maps across 45 training epochs.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Download models (if not present)
npm run download-models

# Run development server
npm run dev
```

Visit `http://localhost:3000`

## 📋 Features

- **Interactive Drawing Canvas** - Sketch MNIST digits
- **Feature Map Visualization** - View internal layer activations as heatmaps
- **Timeline Slider** - Explore model progression through 45 epochs
- **Real-time Inference** - TensorFlow.js running in the browser
- **Performance Optimized** - Model caching, lazy loading

## 🏗️ Architecture

```
Input [28×28×1]
  ↓
Conv2D (16 filters, 3×3) → [26×26×16]
  ↓
MaxPool (2×2) → [13×13×16]
  ↓
Conv2D (32 filters, 3×3) → [11×11×32]
  ↓
MaxPool (2×2) → [5×5×32]
  ↓
Flatten → [800]
  ↓
Dense (64 units) → [64]
  ↓
Dense (10 units) → [10]
```

## 📦 Tech Stack

- **Next.js 15** - React framework with App Router
- **React 18** - UI library
- **TypeScript** - Type safety
- **TensorFlow.js** - Browser-based ML inference
- **Canvas API** - 2D graphics rendering
- **Tailwind CSS** - Styling
- **Three.js** - Optional 3D visualization (future)

## 📊 Visualization

Feature maps are rendered as 2D heatmaps using the **Viridis colormap**:
- Color-blind friendly
- Perceptually uniform
- Scientific standard

## 🔧 Development

```bash
# Type checking
npm run type-check

# Linting
npm run lint

# Build for production
npm run build
```

## 📁 Project Structure

```
cnn-mnist-visualizer/
├── app/
│   ├── components/      # React components
│   ├── styles/         # Global styles
│   ├── layout.tsx      # Root layout
│   ├── page.tsx        # Home page
│   └── visualizer/     # Visualizer page
├── lib/
│   ├── tf/             # TensorFlow.js utilities
│   ├── visualization/  # Rendering functions
│   └── hooks/          # Custom React hooks
├── public/
│   └── models/         # Pre-trained model checkpoints (45 epochs)
├── types/              # TypeScript definitions
└── package.json
```

## 🎯 Usage

1. Navigate to the visualizer page
2. Draw a digit (0-9) on the canvas
3. The network predicts the digit
4. Adjust the timeline slider to see different epochs
5. Feature maps update to show layer activations

## 📈 Performance

- **Model Caching** - Last 3 models kept in memory
- **Lazy Loading** - Models load on-demand
- **Preloading** - Adjacent epochs preload in background
- **Memory Management** - Automatic cleanup of old tensors

## 📝 Notes

- Models stored in `public/models/epoch_0/` through `public/models/epoch_44/`
- Each model: `model.json` + `weights.bin`
- Total size: ~360-450 MB
- Recommended browser: Chrome/Edge for best WebGL performance

## 🔗 References

- [TensorFlow.js Documentation](https://js.tensorflow.org/)
- [Next.js Documentation](https://nextjs.org/docs)
- [CNN Architecture Details](./ARCHITECTURE_ANALYSIS_AND_DEPLOYMENT_GUIDE.md)

## 📄 License

This project is provided for educational purposes.

---

Built with ❤️ for neural network visualization
