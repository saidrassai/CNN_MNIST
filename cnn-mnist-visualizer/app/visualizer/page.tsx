'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { DigitCanvas, DigitCanvasRef } from '../components/Canvas/DigitCanvas';
import { TimelineSlider } from '../components/Timeline/TimelineSlider';
import { FeatureMapDisplay } from '../components/Visualizer/FeatureMapDisplay';
import { NeuralNetwork3D } from '../components/Visualizer/NeuralNetwork3D';
import { NetworkInfo } from '../components/Metrics/NetworkInfo';
import { PredictionChart } from '../components/Metrics/PredictionChart';
import { loadEpochModel } from '../../lib/tf/modelLoader';
import { runInferenceWithActivations } from '../../lib/tf/inference';
import { LoadedModel, ActivationData } from '../../types/model';

export default function VisualizerPage() {
    const [currentEpoch, setCurrentEpoch] = useState(44); // Latest epoch
    const [isLoading, setIsLoading] = useState(false);
    const [model, setModel] = useState<LoadedModel | null>(null);
    const [probabilities, setProbabilities] = useState<Float32Array | null>(null);
    const [activations, setActivations] = useState<ActivationData | null>(null);
    const [inputPixels, setInputPixels] = useState<Float32Array | null>(null);

    const canvasRef = useRef<DigitCanvasRef>(null);

    // Load model when epoch changes
    useEffect(() => {
        let isMounted = true;

        async function fetchModel() {
            setIsLoading(true);
            try {
                // Use relative path for models in public folder
                const loaded = await loadEpochModel(currentEpoch);
                if (isMounted) {
                    setModel(loaded);
                    console.log(`Model for epoch ${currentEpoch} loaded`);

                    // Re-run inference if canvas has content
                    if (canvasRef.current) {
                        const pixels = canvasRef.current.getPixels();
                        if (pixels.some(p => p > 0)) {
                            runInference(loaded, pixels);
                        }
                    }
                }
            } catch (error) {
                console.error("Failed to load model:", error);
            } finally {
                if (isMounted) setIsLoading(false);
            }
        }

        fetchModel();
        return () => { isMounted = false; };
    }, [currentEpoch]);

    const runInference = useCallback(async (activeModel: LoadedModel, pixels: Float32Array) => {
        if (!activeModel?.model) return;

        try {
            const acts = await runInferenceWithActivations(activeModel.model, pixels);
            setProbabilities(acts.output);
            setActivations(acts);
        } catch (err) {
            console.error(err);
        }
    }, []);

    const handlePixelsChange = useCallback((pixels: Float32Array) => {
        setInputPixels(pixels);
        if (model) {
            runInference(model, pixels);
        }
    }, [model, runInference]);

    return (
        <main className="min-h-screen text-white p-4 md:p-8">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="text-center space-y-2">
                    <h1 className="text-4xl md:text-5xl font-bold text-slate-900">CNN Feature Visualizer</h1>
                    <p className="text-slate-900">
                        Explore how the network learns across 45 epochs • Epoch: {currentEpoch}
                    </p>
                </div>

                {/* Timeline Slider */}
                <div className="viz-panel p-6">
                    <TimelineSlider
                        currentEpoch={currentEpoch}
                        onEpochChange={setCurrentEpoch}
                        maxEpochs={45}
                    />
                </div>

                {/* Main Content Grid */}
                <div className="grid lg:grid-cols-3 gap-6">
                    {/* Left Column - Drawing */}
                    <div className="lg:col-span-1 space-y-4">
                        <div className="viz-panel p-6">
                            <h2 className="text-xl font-semibold mb-4 text-slate-100">Draw a Digit</h2>
                            <DigitCanvas
                                ref={canvasRef}
                                isLoading={isLoading}
                                onInference={() => { }}
                                onPixelsChange={handlePixelsChange}
                            />
                        </div>

                        {/* Network Info */}
                        <div className="viz-panel p-6">
                            <NetworkInfo epoch={currentEpoch} />
                        </div>
                    </div>

                    {/* Right Column - Visualization & Metrics */}
                    <div className="lg:col-span-2 space-y-4">
                        {/* 3D Network Structure */}
                        <div className="viz-panel p-6">
                            <h2 className="text-xl font-semibold mb-4 text-slate-100">Network Architecture</h2>
                            <NeuralNetwork3D
                                model={model?.model || null}
                                inputPixels={inputPixels}
                                activations={activations}
                            />
                        </div>

                        {/* Feature Maps & Prediction Row */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="viz-panel p-4">
                                <h3 className="text-lg font-medium mb-3 text-slate-200">Feature Maps</h3>
                                <FeatureMapDisplay
                                    epoch={currentEpoch}
                                    isLoading={isLoading}
                                    onRenderComplete={() => setIsLoading(false)}
                                />
                            </div>

                            <div className="viz-panel p-4">
                                <h3 className="text-lg font-medium mb-3 text-slate-200">Prediction Probability</h3>
                                <PredictionChart probabilities={probabilities || undefined} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer Info */}
                <div className="text-center text-sm text-slate-400 pt-8 border-t border-viz-panel-border">
                    <p>
                        Models loaded from <code className="bg-black/30 px-2 py-1 rounded">/public/models_json/teacher_*.json</code>
                    </p>
                </div>
            </div>
        </main>
    );
}
