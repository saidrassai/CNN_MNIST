
import os
import json
import glob

def fix_model_json():
    # Target directory
    base_dir = os.path.join(os.getcwd(), 'cnn-mnist-visualizer', 'public', 'models')
    
    # Find all model.json files
    pattern = os.path.join(base_dir, 'epoch_*', 'model.json')
    files = glob.glob(pattern)
    
    print(f"Found {len(files)} model.json files.")
    
    for file_path in files:
        with open(file_path, 'r') as f:
            data = json.load(f)
            
        modified = False
        
        # Check weights manifest
        if 'weightsManifest' in data:
            for manifest_group in data['weightsManifest']:
                if 'weights' in manifest_group:
                    for weight_entry in manifest_group['weights']:
                        name = weight_entry.get('name', '')
                        if name.startswith('sequential/'):
                            # Remove 'sequential/' prefix
                            new_name = name.replace('sequential/', '', 1)
                            weight_entry['name'] = new_name
                            modified = True
                            
        if modified:
            print(f"Fixing {file_path}")
            with open(file_path, 'w') as f:
                json.dump(data, f, indent=None, separators=(',', ':'))
        else:
            # check if it needs fixing but maybe different prefix?
            # Just logs
            pass

if __name__ == '__main__':
    fix_model_json()
