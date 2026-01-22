#!/usr/bin/env python3
"""
Converts TensorFlow.js models (model.json + .bin files) to the 
Neural-Network-Visualisation JSON weight format.

This handles the CNN model architecture and converts binary weights
to base64-encoded float16 JSON format.
"""

import os
import json
import base64
import numpy as np
from pathlib import Path
from typing import Dict, List, Tuple, Any


def float32_to_float16(data: np.ndarray) -> bytes:
    """Convert float32 array to float16 bytes."""
    float16_data = data.astype(np.float16)
    return float16_data.tobytes()


def encode_weights_to_base64(data: np.ndarray) -> str:
    """Convert numpy array to base64-encoded float16 string."""
    if isinstance(data, (list, tuple)):
        data = np.array(data)
    float16_bytes = float32_to_float16(data)
    base64_str = base64.b64encode(float16_bytes).decode('utf-8')
    return base64_str


def read_tfjs_weights(model_json_path: str, bin_path: str) -> Dict[str, np.ndarray]:
    """
    Read TensorFlow.js model.json and binary weights file.
    Returns a dictionary mapping weight names to numpy arrays.
    """
    print(f"  Reading model.json: {Path(model_json_path).name}")
    with open(model_json_path, 'r') as f:
        model_json = json.load(f)
    
    print(f"  Reading weights: {Path(bin_path).name}")
    with open(bin_path, 'rb') as f:
        bin_data = f.read()
    
    # Extract weight manifest
    weights_manifest = model_json.get('weightsManifest', [])
    if not weights_manifest:
        raise ValueError("No weightsManifest found in model.json")
    
    # Read all weights from binary file
    weights_dict = {}
    offset = 0
    
    for manifest_group in weights_manifest:
        for weight_info in manifest_group['weights']:
            name = weight_info['name']
            shape = weight_info['shape']
            dtype = weight_info.get('dtype', 'float32')
            
            # Calculate size
            size = np.prod(shape)
            
            if dtype == 'float32':
                bytes_per_element = 4
                dtype_obj = np.float32
            else:
                raise ValueError(f"Unsupported dtype: {dtype}")
            
            # Extract bytes for this weight
            byte_length = size * bytes_per_element
            weight_bytes = bin_data[offset:offset + byte_length]
            offset += byte_length
            
            # Convert to numpy array
            weight_array = np.frombuffer(weight_bytes, dtype=dtype_obj).reshape(shape)
            weights_dict[name] = weight_array
    
    return weights_dict, model_json


def get_layer_type_and_name(layer_name: str, model_topology: Dict) -> Tuple[str, str]:
    """Extract layer type from model topology."""
    layers_config = model_topology.get('model_config', {}).get('config', {}).get('layers', [])
    
    for i, layer in enumerate(layers_config):
        # Remove prefix like 'sequential/' if present
        layer_name_clean = layer_name.replace('sequential/', '')
        config_name = layer.get('config', {}).get('name', '')
        
        if config_name in layer_name_clean or layer_name_clean.startswith(config_name):
            return layer['class_name'], config_name
    
    return 'Unknown', layer_name


def create_snapshot_from_tfjs(weights_dict: Dict[str, np.ndarray], 
                               model_json: Dict) -> Dict[str, Any]:
    """
    Convert TensorFlow.js weights to snapshot JSON format.
    Handles Conv2D layers by flattening spatial dimensions.
    """
    layers_data = []
    layer_index = 0
    model_topology = model_json.get('modelTopology', {})
    
    # Group weights by layer
    processed_weights = set()
    
    for weight_name, weight_array in sorted(weights_dict.items()):
        if weight_name in processed_weights:
            continue
        
        # Parse weight name: sequential/layer_name/kernel or sequential/layer_name/bias
        parts = weight_name.split('/')
        if len(parts) < 3:
            continue
        
        layer_name = parts[1]
        weight_type = parts[2]  # 'kernel' or 'bias'
        
        # Skip if we've already processed this layer
        kernel_name = f"sequential/{layer_name}/kernel"
        bias_name = f"sequential/{layer_name}/bias"
        
        if weight_type == 'kernel' and kernel_name not in processed_weights:
            # Extract kernel and bias
            kernel = weight_array
            bias = weights_dict.get(bias_name, None)
            
            # Get layer type
            layer_type, clean_name = get_layer_type_and_name(weight_name, model_topology)
            
            # Skip non-trainable layers
            if layer_type in ['InputLayer', 'Flatten', 'MaxPooling2D', 'Dropout']:
                processed_weights.add(kernel_name)
                if bias_name in weights_dict:
                    processed_weights.add(bias_name)
                continue
            
            # For Conv2D: reshape (H, W, in_channels, out_channels) -> (in_channels*H*W, out_channels)
            if layer_type == 'Conv2D':
                h, w, in_c, out_c = kernel.shape
                kernel_flat = kernel.reshape(h * w * in_c, out_c)
            else:
                # Dense layer - already 2D
                kernel_flat = kernel
            
            layer_data = {
                'layer_index': layer_index,
                'name': clean_name,
                'activation': 'relu' if layer_type != 'Conv2D' else 'relu',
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
            
            # Set activation based on layer type and position
            if layer_type == 'Dense':
                # Last dense layer usually has softmax
                if 'dense_1' in clean_name or clean_name == 'dense_1':
                    layer_data['activation'] = 'softmax'
                else:
                    layer_data['activation'] = 'relu'
            elif layer_type == 'Conv2D':
                layer_data['activation'] = 'relu'
            
            layers_data.append(layer_data)
            layer_index += 1
            
            processed_weights.add(kernel_name)
            if bias_name in weights_dict:
                processed_weights.add(bias_name)
    
    return {'layers': layers_data}


def convert_epoch(epoch_dir: str, output_dir: str) -> bool:
    """Convert a single epoch's TensorFlow.js model to JSON format."""
    epoch_name = Path(epoch_dir).name
    print(f"\n  Converting {epoch_name}...")
    
    try:
        model_json_path = os.path.join(epoch_dir, 'model.json')
        bin_path = os.path.join(epoch_dir, 'group1-shard1of1.bin')
        
        if not os.path.exists(model_json_path):
            print(f"    ✗ model.json not found")
            return False
        
        if not os.path.exists(bin_path):
            print(f"    ✗ Binary weights file not found")
            return False
        
        # Read weights
        weights_dict, model_json = read_tfjs_weights(model_json_path, bin_path)
        
        # Convert to snapshot format
        snapshot = create_snapshot_from_tfjs(weights_dict, model_json)
        
        # Save output
        os.makedirs(output_dir, exist_ok=True)
        output_file = os.path.join(output_dir, f"{epoch_name}.json")
        
        with open(output_file, 'w') as f:
            json.dump(snapshot, f, indent=2)
        
        # Report size
        file_size_kb = os.path.getsize(output_file) / 1024
        print(f"    ✓ Saved: {file_size_kb:.1f} KB")
        return True
        
    except Exception as e:
        print(f"    ✗ Error: {e}")
        import traceback
        traceback.print_exc()
        return False


def main():
    """Convert all CNN epochs from TensorFlow.js format to JSON."""
    print("=" * 70)
    print("CNN MNIST: TENSORFLOW.JS -> VISUALIZATION JSON CONVERTER")
    print("=" * 70)
    
    models_dir = Path(__file__).parent / "public" / "models"
    output_dir = Path(__file__).parent / "public" / "models_json"
    
    if not models_dir.exists():
        print(f"\n✗ Models directory not found: {models_dir}")
        return
    
    # Find all epoch directories
    epoch_dirs = sorted([d for d in models_dir.iterdir() if d.is_dir()])
    
    print(f"\nFound {len(epoch_dirs)} epochs")
    print(f"Input:  {models_dir}")
    print(f"Output: {output_dir}\n")
    
    success_count = 0
    for epoch_dir in epoch_dirs:
        if convert_epoch(str(epoch_dir), str(output_dir)):
            success_count += 1
    
    print("\n" + "=" * 70)
    print(f"CONVERSION COMPLETE: {success_count}/{len(epoch_dirs)} epochs converted")
    print("=" * 70)


if __name__ == "__main__":
    main()
