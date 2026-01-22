import * as tf from '@tensorflow/tfjs';
import { LoadedModel, CNNModelMetadata } from '@/types/model';

const modelCache = new Map<number, LoadedModel>();

/**
 * Load a CNN model for a specific epoch
 * Implements caching to prevent memory exhaustion
 */
export async function loadEpochModel(epoch: number, basePath: string = '/models'): Promise<LoadedModel> {
    // Check cache
    if (modelCache.has(epoch)) {
        const cached = modelCache.get(epoch);
        if (cached) {
            console.log(`✓ Model epoch ${epoch} loaded from cache`);
            return cached;
        }
    }

    try {
        console.log(`Loading model for epoch ${epoch}...`);
        const modelPath = `${basePath}/epoch_${epoch}/model.json`;

        // Fetch metadata
        const metadataResponse = await fetch(modelPath);
        if (!metadataResponse.ok) {
            throw new Error(`Failed to fetch metadata for epoch ${epoch}: ${metadataResponse.status}`);
        }
        const metadata = (await metadataResponse.json()) as CNNModelMetadata;

        // Load TensorFlow.js model
        // Skip IndexedDB cache on development to load fresh models
        const model = await tf.loadLayersModel(
            tf.io.http(modelPath, { requestInit: { cache: 'no-cache' } })
        );

        const loaded: LoadedModel = {
            model,
            metadata,
            modelPath,
            epoch,
        };

        // Store in cache
        modelCache.set(epoch, loaded);
        console.log(`✓ Model epoch ${epoch} loaded and cached`);

        // Keep only last 3 models in memory to avoid exhaustion
        if (modelCache.size > 3) {
            const entries = Array.from(modelCache.entries());
            const [firstEpoch, firstModel] = entries[0];

            if (firstModel.model) {
                firstModel.model.dispose();
            }
            modelCache.delete(firstEpoch);
            console.log(`💾 Cleared model from memory for epoch ${firstEpoch}`);
        }

        return loaded;
    } catch (error) {
        console.error(`Error loading model for epoch ${epoch}:`, error);
        throw new Error(`Failed to load model for epoch ${epoch}: ${error}`);
    }
}

/**
 * Preload adjacent epochs in background
 */
export function preloadAdjacentEpochs(currentEpoch: number, basePath: string = '/models') {
    const preload = async () => {
        if (currentEpoch > 0) {
            try {
                await loadEpochModel(currentEpoch - 1, basePath).catch(() => {
                    // Silently fail, just for preloading
                });
            } catch (_e) {
                // Preload failure is not critical
            }
        }
        if (currentEpoch < 44) {
            try {
                await loadEpochModel(currentEpoch + 1, basePath).catch(() => {
                    // Silently fail
                });
            } catch (_e) {
                // Preload failure is not critical
            }
        }
    };

    // Non-blocking preload
    setTimeout(preload, 100);
}

/**
 * Clear all cached models
 */
export function clearModelCache() {
    modelCache.forEach((loaded) => {
        if (loaded.model) {
            loaded.model.dispose();
        }
    });
    modelCache.clear();
    console.log('✓ Model cache cleared');
}

/**
 * Get cache stats for debugging
 */
export function getModelCacheStats() {
    return {
        size: modelCache.size,
        epochs: Array.from(modelCache.keys()).sort((a, b) => a - b),
    };
}
