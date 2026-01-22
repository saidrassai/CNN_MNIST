import json

f = json.load(open('public/models_json/epoch_0.json'))
print('Layers in epoch_0:')
print('=' * 60)
for layer in f['layers']:
    print(f"\nLayer {layer['layer_index']}: {layer['name']}")
    print(f"  Activation: {layer['activation']}")
    print(f"  Weights shape: {layer['weights']['shape']}")
    if 'biases' in layer:
        print(f"  Biases shape: {layer['biases']['shape']}")
    data_len = len(layer['weights']['data'])
    print(f"  Weights data: {data_len} chars (base64)")
