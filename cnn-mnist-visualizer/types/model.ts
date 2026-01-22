import * as tf from '@tensorflow/tfjs';

export interface WeightInfo {
    name: string;
    shape: number[];
    dtype: string;
}

export interface WeightsManifest {
    paths: string[];
    weights: WeightInfo[];
}

export interface CNNModelMetadata {
    format: string;
    generatedBy: string;
    convertedBy: string;
    modelTopology: {
        keras_version: string;
        backend: string;
        model_config: {
            class_name: string;
            config: {
                name: string;
                layers: LayerConfig[];
            };
        };
        training_config?: {
            loss: string;
            metrics: string[];
        };
    };
    weightsManifest: WeightsManifest[];
}

export interface LayerConfig {
    class_name: 'Conv2D' | 'MaxPooling2D' | 'Flatten' | 'Dense' | 'Dropout' | 'InputLayer';
    config: {
        name: string;
        trainable?: boolean;
        filters?: number;
        kernel_size?: [number, number];
        strides?: [number, number] | number;
        padding?: string;
        activation?: string;
        use_bias?: boolean;
        units?: number;
        rate?: number;
        pool_size?: [number, number];
        data_format?: string;
        batch_shape?: number[];
        [key: string]: any;
    };
}

export interface TimelineEntry {
    epoch: number;
    label: string;
    description: string;
    testAccuracy: number | null;
    trainingLoss: number | null;
}

export interface TimelineMetadata {
    epochs: TimelineEntry[];
}

export interface ActivationData {
    conv1: Float32Array;
    pool1: Float32Array;
    conv2: Float32Array;
    pool2: Float32Array;
    flatten: Float32Array;
    dense: Float32Array;
    output: Float32Array;
}

export interface LoadedModel {
    model: tf.LayersModel;
    metadata: CNNModelMetadata;
    modelPath: string;
    epoch: number;
}

export interface LayerInfo {
    name: string;
    type: string;
    inputShape: number[];
    outputShape: number[];
    params: number;
    trainable: boolean;
}

export interface NetworkSummary {
    totalParams: number;
    totalLayers: number;
    layers: LayerInfo[];
    inputShape: number[];
    outputShape: number[];
}
