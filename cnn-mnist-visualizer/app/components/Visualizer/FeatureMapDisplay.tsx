'use client';

import { useEffect, useRef } from 'react';
import { useModelLoader } from '@/lib/hooks';

interface FeatureMapDisplayProps {
    epoch: number;
    isLoading: boolean;
    onRenderComplete?: () => void;
}

export function FeatureMapDisplay({ epoch, isLoading, onRenderComplete }: FeatureMapDisplayProps) {
    const { model, isLoading: modelLoading } = useModelLoader(epoch);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!model || !canvasRef.current) return;

        const renderFeatureMaps = async () => {
            try {
                const ctx = canvasRef.current!.getContext('2d');
                if (!ctx) return;

                ctx.clearRect(0, 0, canvasRef.current!.width, canvasRef.current!.height);
                ctx.fillStyle = 'rgba(18, 26, 48, 1)'; // viz-grid-bg solid
                ctx.fillRect(0, 0, canvasRef.current!.width, canvasRef.current!.height);

                ctx.fillStyle = 'rgba(173, 205, 255, 0.85)'; // Text color from reference
                ctx.font = '14px monospace';
                ctx.fillText('Feature Map Visualization', 10, 30);
                ctx.fillText(`Epoch ${epoch}`, 10, 60);
                ctx.fillText('(Canvas rendering in development)', 10, 90);

                onRenderComplete?.();
            } catch (error) {
                console.error('Error rendering feature maps:', error);
                onRenderComplete?.();
            }
        };

        renderFeatureMaps();
    }, [model, epoch, onRenderComplete]);

    return (
        <div className="space-y-4">
            <div className="bg-viz-grid-bg rounded-lg overflow-hidden border border-viz-panel-border/30 shadow-inner">
                <canvas
                    ref={canvasRef}
                    width={600}
                    height={400}
                    className="w-full"
                />
            </div>

            {modelLoading && (
                <div className="flex items-center justify-center space-x-2 text-slate-400">
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent" />
                    <span className="text-sm">Loading model for epoch {epoch}...</span>
                </div>
            )}

            {isLoading && (
                <div className="flex items-center justify-center space-x-2 text-slate-400">
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-purple-500 border-t-transparent" />
                    <span className="text-sm">Rendering feature maps...</span>
                </div>
            )}
        </div>
    );
}
