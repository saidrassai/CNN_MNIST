import * as tf from '@tensorflow/tfjs';
import { ActivationData } from '@/types/model';

/**
 * Run inference and capture layer activations
 */
export async function runInferenceWithActivations(
    model: tf.LayersModel,
    imagePixels: Float32Array,
): Promise<ActivationData> {
    return tf.tidy(() => {
        // Normalize input: [0, 1] range expected
        const input = tf.tensor4d(imagePixels, [1, 28, 28, 1]);

        // Get intermediate layer outputs
        try {
            // Conv1 -> [1, 26, 26, 16]
            const conv1Layer = model.getLayer('conv2d');
            const conv1Model = tf.model({
                inputs: model.inputs,
                outputs: conv1Layer?.output || model.outputs[0],
            });
            const conv1Output = conv1Model.predict(input) as tf.Tensor;

            // Pool1 -> [1, 13, 13, 16]
            const pool1Layer = model.getLayer('max_pooling2d');
            const pool1Model = tf.model({
                inputs: model.inputs,
                outputs: pool1Layer?.output || model.outputs[0],
            });
            const pool1Output = pool1Model.predict(input) as tf.Tensor;

            // Conv2 -> [1, 11, 11, 32]
            const conv2Layer = model.getLayer('conv2d_1');
            const conv2Model = tf.model({
                inputs: model.inputs,
                outputs: conv2Layer?.output || model.outputs[0],
            });
            const conv2Output = conv2Model.predict(input) as tf.Tensor;

            // Pool2 -> [1, 5, 5, 32]
            const pool2Layer = model.getLayer('max_pooling2d_1');
            const pool2Model = tf.model({
                inputs: model.inputs,
                outputs: pool2Layer?.output || model.outputs[0],
            });
            const pool2Output = pool2Model.predict(input) as tf.Tensor;

            // Flatten -> [1, 800]
            const flattenLayer = model.getLayer('flatten');
            const flattenModel = tf.model({
                inputs: model.inputs,
                outputs: flattenLayer?.output || model.outputs[0],
            });
            const flattenOutput = flattenModel.predict(input) as tf.Tensor;

            // Dense -> [1, 64]
            const denseLayer = model.getLayer('dense');
            const denseModel = tf.model({
                inputs: model.inputs,
                outputs: denseLayer?.output || model.outputs[0],
            });
            const denseOutput = denseModel.predict(input) as tf.Tensor;

            // Final output -> [1, 10]
            const output = model.predict(input) as tf.Tensor;

            // Synchronously extract data (within tidy context)
            return {
                conv1: new Float32Array(conv1Output.dataSync()),
                pool1: new Float32Array(pool1Output.dataSync()),
                conv2: new Float32Array(conv2Output.dataSync()),
                pool2: new Float32Array(pool2Output.dataSync()),
                flatten: new Float32Array(flattenOutput.dataSync()),
                dense: new Float32Array(denseOutput.dataSync()),
                output: new Float32Array(output.dataSync()),
            };
        } catch (error) {
            console.error('Error during inference:', error);
            // Return empty activations on error
            return {
                conv1: new Float32Array(26 * 26 * 16),
                pool1: new Float32Array(13 * 13 * 16),
                conv2: new Float32Array(11 * 11 * 32),
                pool2: new Float32Array(5 * 5 * 32),
                flatten: new Float32Array(800),
                dense: new Float32Array(64),
                output: new Float32Array(10),
            };
        }
    });
}

/**
 * Extract single channel from 4D tensor data
 */
export function extractChannel(
    data: Float32Array,
    height: number,
    width: number,
    channels: number,
    channelIndex: number,
): Float32Array {
    if (channelIndex < 0 || channelIndex >= channels) {
        throw new Error(`Invalid channel index: ${channelIndex}`);
    }

    const channelSize = height * width;
    const totalSize = channelSize * channels;

    if (data.length !== totalSize) {
        throw new Error(`Data size mismatch: expected ${totalSize}, got ${data.length}`);
    }

    const result = new Float32Array(channelSize);
    const offset = channelIndex * channelSize;

    for (let i = 0; i < channelSize; i++) {
        result[i] = data[offset + i];
    }

    return result;
}

/**
 * Compute output shape of Conv2D layer
 */
export function computeConv2DOutputShape(
    inputHeight: number,
    inputWidth: number,
    kernelSize: number,
    stride: number = 1,
    padding: string = 'valid',
): [number, number] {
    let outHeight: number;
    let outWidth: number;

    if (padding === 'valid') {
        outHeight = Math.floor((inputHeight - kernelSize) / stride) + 1;
        outWidth = Math.floor((inputWidth - kernelSize) / stride) + 1;
    } else if (padding === 'same') {
        outHeight = Math.ceil(inputHeight / stride);
        outWidth = Math.ceil(inputWidth / stride);
    } else {
        throw new Error(`Unknown padding: ${padding}`);
    }

    return [outHeight, outWidth];
}

/**
 * Compute output shape of MaxPooling2D layer
 */
export function computeMaxPooling2DOutputShape(
    inputHeight: number,
    inputWidth: number,
    poolSize: number = 2,
    stride: number | null = null,
    padding: string = 'valid',
): [number, number] {
    const actualStride = stride ?? poolSize;
    let outHeight: number;
    let outWidth: number;

    if (padding === 'valid') {
        outHeight = Math.floor((inputHeight - poolSize) / actualStride) + 1;
        outWidth = Math.floor((inputWidth - poolSize) / actualStride) + 1;
    } else if (padding === 'same') {
        outHeight = Math.ceil(inputHeight / actualStride);
        outWidth = Math.ceil(inputWidth / actualStride);
    } else {
        throw new Error(`Unknown padding: ${padding}`);
    }

    return [outHeight, outWidth];
}
