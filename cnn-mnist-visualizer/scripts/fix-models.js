const fs = require('fs');
const path = require('path');

const modelsDir = path.join(__dirname, '../public/models');

// Process all epochs
for (let i = 0; i < 45; i++) {
    const epochDir = path.join(modelsDir, `epoch_${i}`);
    const modelJsonPath = path.join(epochDir, 'model.json');
    const weightsPath = path.join(epochDir, 'group1-shard1of1.bin');

    if (!fs.existsSync(modelJsonPath)) {
        console.log(`⚠️  Skipping epoch_${i} - model.json not found`);
        continue;
    }

    try {
        let modelContent = fs.readFileSync(modelJsonPath, 'utf8');
        let modelObj = JSON.parse(modelContent);

        // Get the model topology
        const topology = modelObj.modelTopology;
        if (!topology) {
            console.log(`⚠️  epoch_${i}: No modelTopology found`);
            continue;
        }

        // Fix layer names from Keras format to TensorFlow.js format
        const layers = topology.model_config?.config?.layers || [];
        const nameMap = {};

        layers.forEach((layer, idx) => {
            const oldName = layer.config?.name;
            // Map Keras names to expected TF.js naming convention
            if (layer.class_name === 'Conv2D' && oldName) {
                nameMap[`${oldName}/kernel:0`] = `${oldName}/kernel`;
                nameMap[`${oldName}/bias:0`] = `${oldName}/bias`;
            } else if (layer.class_name === 'Dense' && oldName) {
                nameMap[`${oldName}/kernel:0`] = `${oldName}/kernel`;
                nameMap[`${oldName}/bias:0`] = `${oldName}/bias`;
            } else if (layer.class_name === 'BatchNormalization' && oldName) {
                nameMap[`${oldName}/gamma:0`] = `${oldName}/gamma`;
                nameMap[`${oldName}/beta:0`] = `${oldName}/beta`;
                nameMap[`${oldName}/moving_mean:0`] = `${oldName}/moving_mean`;
                nameMap[`${oldName}/moving_variance:0`] = `${oldName}/moving_variance`;
            }
        });

        // Fix InputLayer: convert batch_shape to batchInputShape
        layers.forEach((layer) => {
            if (layer.class_name === 'InputLayer' && layer.config?.batch_shape) {
                layer.config.batchInputShape = layer.config.batch_shape;
                delete layer.config.batch_shape;
            }
        });

        // Update weights_entries names if they exist
        if (modelObj.weightsManifest) {
            modelObj.weightsManifest.forEach(manifest => {
                if (manifest.weights) {
                    manifest.weights.forEach(weight => {
                        // Clean up weight names: remove :0 suffix if present
                        if (weight.name && weight.name.endsWith(':0')) {
                            weight.name = weight.name.slice(0, -2);
                        }
                    });
                }
            });
        }

        // Write back the corrected model
        fs.writeFileSync(modelJsonPath, JSON.stringify(modelObj, null, 2));
        console.log(`✓ epoch_${i}: Fixed model topology and layer names`);

    } catch (error) {
        console.error(`✗ epoch_${i}: ${error.message}`);
    }
}

console.log('\n✅ Model conversion complete!');
