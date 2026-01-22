export interface FeatureMapRendererOptions {
    colorMap?: 'viridis' | 'jet' | 'hot' | 'gray' | 'cool-warm';
    cellSize?: number;
    padding?: number;
    normalize?: boolean;
}

export interface RGB {
    r: number;
    g: number;
    b: number;
}

export interface ColorMap {
    name: string;
    getColor: (t: number) => RGB;
}

export interface HeatmapData {
    data: Float32Array;
    width: number;
    height: number;
    channels: number;
    min: number;
    max: number;
}

export interface NeuronDetailPayload {
    layerLabel: string;
    neuronIndex: number;
    layerIndex: number;
    previousLayerSize: number;
    nextLayerSize: number;
    activation: string;
    bias: number | null;
    preActivation: number | null;
    incoming: Array<{
        sourceIndex: number;
        sourceActivation: number;
        weight: number;
        contribution: number;
    }>;
    outgoing: Array<{
        targetIndex: number;
        targetActivation: number;
        weight: number;
        contribution: number;
    }>;
}
