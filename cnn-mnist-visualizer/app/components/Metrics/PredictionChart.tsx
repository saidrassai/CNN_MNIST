'use client';

import { useEffect, useRef } from 'react';

interface PredictionChartProps {
    probabilities?: number[] | Float32Array;
}

export function PredictionChart({ probabilities = [] }: PredictionChartProps) {
    const chartRef = useRef<HTMLCanvasElement>(null);
    const displayPredictions = probabilities.length > 0
        ? Array.from(probabilities)
        : Array(10).fill(0.1); // Placeholder values if empty

    useEffect(() => {
        if (!chartRef.current) return;

        const ctx = chartRef.current.getContext('2d');
        if (!ctx) return;

        const width = chartRef.current.width;
        const height = chartRef.current.height;
        const barWidth = width / 10 - 4;

        // Clear
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = 'rgba(18, 26, 48, 1)'; // viz-grid-bg solid
        ctx.fillRect(0, 0, width, height);

        // Draw bars
        displayPredictions.forEach((pred, i) => {
            // Cap visual height at 1.0 (100%)
            const val = Math.max(0, Math.min(1, pred));
            const barHeight = val * (height - 40);
            const x = i * (barWidth + 4) + 2;
            const y = height - barHeight - 20;

            // Bar gradient
            const gradient = ctx.createLinearGradient(x, height - 20, x, y);
            gradient.addColorStop(0, '#3b82f6');
            gradient.addColorStop(1, '#8b5cf6');

            ctx.fillStyle = gradient;
            ctx.fillRect(x, y, barWidth, barHeight);

            // Label (digit)
            ctx.fillStyle = '#94a3b8';
            ctx.font = '12px Inter';
            ctx.textAlign = 'center';
            ctx.fillText(i.toString(), x + barWidth / 2, height - 5);

            // Value (%)
            if (val > 0.01) {
                ctx.fillStyle = '#fff';
                ctx.font = '10px Inter';
                ctx.fillText((val * 100).toFixed(0) + '%', x + barWidth / 2, y - 5);
            }
        });
    }, [displayPredictions]);

    const maxVal = Math.max(...displayPredictions);
    const argmax = displayPredictions.indexOf(maxVal);

    return (
        <div className="space-y-4">
            <div className="bg-viz-grid-bg rounded-lg overflow-hidden border border-viz-panel-border/30 shadow-inner">
                <canvas ref={chartRef} width={500} height={200} className="w-full" />
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div className="bg-viz-grid-bg/50 border border-viz-panel-border/20 rounded p-3">
                    <div className="text-xs text-slate-400">Prediction</div>
                    <div className="text-2xl font-bold text-blue-400">
                        {probabilities.length > 0 ? argmax : '-'}
                    </div>
                </div>
                <div className="bg-viz-grid-bg/50 border border-viz-panel-border/20 rounded p-3">
                    <div className="text-xs text-slate-400">Confidence</div>
                    <div className="text-2xl font-bold text-green-400">
                        {probabilities.length > 0 ? (maxVal * 100).toFixed(1) + '%' : '-'}
                    </div>
                </div>
            </div>
        </div>
    );
}
