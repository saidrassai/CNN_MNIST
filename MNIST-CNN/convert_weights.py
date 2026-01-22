#!/usr/bin/env python3
"""
Converts Keras/TensorFlow.js models to the JSON weight format used by
Neural-Network-Visualisation project.

The target format stores weights as base64-encoded float16 data for efficient
web delivery and visualization.
"""

import os
import json
import base64
import numpy as np
import tensorflow as tf
from pathlib import Path
from typing import Dict, List, Tuple, Any

# Import from compat module if available, otherwise use tf.keras
try:
    from tensorflow.python.keras.saving import hdf5_format
except ImportError:
    hdf5_format = None


def float32_to_float16(data: np.ndarray) -> bytes:
    """Convert float32 array to float16 bytes."""
    float16_data = data.astype(np.float16)
    return float16_data.tobytes()


def encode_weights_to_base64(data: np.ndarray) -> str:
    """Convert numpy array to base64-encoded float16 string."""
    float16_bytes = float32_to_float16(data)
    base64_str = base64.b64encode(float16_bytes).decode('utf-8')
    return base64_str


def load_keras_model(model_path: str) -> tf.keras.Model:
    """Load a Keras model from .keras or .h5 file."""
    print(f"Loading model: {model_path}")
    try:
        model = tf.keras.models.load_model(model_path)
        return model
    except Exception as e:
        print(f"Error loading {model_path}: {e}")
        raise


def extract_layer_data(layer: tf.keras.layers.Layer) -> Dict[str, Any]:
    """Extract weights and biases from a keras layer."""
    weights = layer.get_weights()
    
    if len(weights) < 1:
        return None
    
    # For dense layers: [kernel, bias]
    # For conv layers: [kernel, bias]
    kernel = weights[0]
    bias = weights[1] if len(weights) > 1 else None
    
    # Flatten kernel for dense layers or fully connected representation
    if kernel.ndim > 2:
        # Conv layer - reshape to 2D for visualization
        # For Conv2D: (height, width, in_channels, out_channels)
        # Reshape to (in_channels * height * width, out_channels)
        kernel_flat = kernel.reshape(-1, kernel.shape[-1])
    else:
        kernel_flat = kernel
    
    layer_data = {
        'weights': {
            'shape': list(kernel_flat.shape),
            'data': encode_weights_to_base64(kernel_flat.astype(np.float32))
        }
    }
    
    if bias is not None:
        layer_data['biases'] = {
            'shape': list(bias.shape),
            'data': encode_weights_to_base64(bias.astype(np.float32))
        }
    
    return layer_data


def model_to_snapshot_json(model: tf.keras.Model, model_name: str = "model") -> Dict[str, Any]:
    """Convert entire model to snapshot JSON format."""
    layers_data = []
    
    for layer_idx, layer in enumerate(model.layers):
        # Skip input and flatten layers for visualization
        if isinstance(layer, (tf.keras.layers.InputLayer, tf.keras.layers.Flatten)):
            continue
        
        # Only process layers with weights
        if not layer.weights:
            continue
        
        layer_data = extract_layer_data(layer)
        if layer_data is None:
            continue
        
        # Add metadata
        layer_data['layer_index'] = layer_idx
        layer_data['name'] = layer.name or f"layer_{layer_idx}"
        
        # Determine activation function
        if hasattr(layer, 'activation'):
            activation_name = layer.activation.__name__ if hasattr(layer.activation, '__name__') else str(layer.activation)
        else:
            activation_name = 'linear'
        
        layer_data['activation'] = activation_name
        
        layers_data.append(layer_data)
    
    snapshot = {
        'model_name': model_name,
        'layers': layers_data
    }
    
    return snapshot


def convert_saved_model(model_dir: str, output_json: str) -> None:
    """Convert a TensorFlow SavedModel to JSON format."""
    print(f"\nConverting SavedModel from: {model_dir}")
    
    try:
        model = tf.keras.models.load_model(model_dir)
        snapshot = model_to_snapshot_json(model, Path(model_dir).name)
        
        with open(output_json, 'w') as f:
            json.dump(snapshot, f, indent=2)
        
        print(f"✓ Saved to: {output_json}")
        return True
    except Exception as e:
        print(f"✗ Error converting {model_dir}: {e}")
        return False


def convert_keras_files(keras_dir: str, output_dir: str) -> None:
    """Convert all .keras files in a directory."""
    os.makedirs(output_dir, exist_ok=True)
    
    keras_files = list(Path(keras_dir).glob("*.keras")) + list(Path(keras_dir).glob("*.h5"))
    
    print(f"\nFound {len(keras_files)} model files in {keras_dir}")
    
    for model_file in sorted(keras_files):
        try:
            model = load_keras_model(str(model_file))
            model_name = model_file.stem
            snapshot = model_to_snapshot_json(model, model_name)
            
            output_json = os.path.join(output_dir, f"{model_name}.json")
            with open(output_json, 'w') as f:
                json.dump(snapshot, f, indent=2)
            
            print(f"✓ {model_file.name} -> {Path(output_json).name}")
            
        except Exception as e:
            print(f"✗ Error processing {model_file.name}: {e}")
            import traceback
            traceback.print_exc()


def main():
    """Main conversion routine."""
    print("=" * 60)
    print("KERAS/TENSORFLOW.JS TO JSON WEIGHT CONVERTER")
    print("=" * 60)
    
    # Paths
    base_dir = Path(__file__).parent
    exports_dir = base_dir / "exports"
    
    # Convert teacher weights
    teacher_dir = exports_dir / "teacher_weights"
    if teacher_dir.exists():
        print("\n[1] Converting Teacher Weights")
        print("-" * 60)
        teacher_output = exports_dir / "teacher_weights_json"
        convert_keras_files(str(teacher_dir), str(teacher_output))
    
    # Convert student weights (if in saved_model format)
    student_dir = exports_dir / "student_wieghts" / "saved_model"
    if student_dir.exists():
        print("\n[2] Converting Student SavedModel")
        print("-" * 60)
        student_output = exports_dir / "student_weights.json"
        convert_saved_model(str(student_dir), str(student_output))
    
    # Convert student keras weights if available
    student_keras_dir = exports_dir / "student_wieghts" / "keras"
    if student_keras_dir.exists():
        print("\n[3] Converting Student Keras Models")
        print("-" * 60)
        student_keras_output = exports_dir / "student_keras_json"
        convert_keras_files(str(student_keras_dir), str(student_keras_output))
    
    print("\n" + "=" * 60)
    print("CONVERSION COMPLETE")
    print("=" * 60)


if __name__ == "__main__":
    main()
