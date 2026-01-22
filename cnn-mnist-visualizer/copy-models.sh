#!/bin/bash

# Script to copy models from source to public/models directory
# Usage: ./copy-models.sh

SOURCE_DIR="../../MNIST-CNN/exports/student_wieghts_visualizer_steps_tfjs"
DEST_DIR="./public/models"

echo "📦 Copying MNIST-CNN models to public directory..."

# Create destination if it doesn't exist
mkdir -p "$DEST_DIR"

# Copy all epochs
for i in {0..44}; do
    if [ -d "$SOURCE_DIR/epoch_$i" ]; then
        echo "Copying epoch $i..."
        mkdir -p "$DEST_DIR/epoch_$i"
        cp "$SOURCE_DIR/epoch_$i/model.json" "$DEST_DIR/epoch_$i/"
        cp "$SOURCE_DIR/epoch_$i/weights.bin" "$DEST_DIR/epoch_$i/"
    else
        echo "⚠️  Warning: epoch_$i not found"
    fi
done

echo "✅ Models copied successfully!"
echo "📊 Total size: $(du -sh $DEST_DIR | cut -f1)"
