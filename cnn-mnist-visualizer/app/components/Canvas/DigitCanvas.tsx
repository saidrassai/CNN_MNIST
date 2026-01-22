'use client';

import React, { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';

interface DigitCanvasProps {
    isLoading?: boolean;
    onInference?: () => void;
    // Callback when pixels change (optional, for real-time updates)
    onPixelsChange?: (pixels: Float32Array) => void;
}

export interface DigitCanvasRef {
    getPixels: () => Float32Array;
    clear: () => void;
    canvas: HTMLCanvasElement | null;
}

const ROWS = 28;
const COLS = 28;
const CELL_SIZE = 16; // Display size per cell (approx)

function clamp(value: number, min: number, max: number) {
    return Math.min(max, Math.max(min, value));
}

/**
 * 28×28 Grid-based Drawing Canvas for MNIST digits
 * Mimics style and behavior of the reference Neural-Network-Visualisation-main
 */
export const DigitCanvas = forwardRef<DigitCanvasRef, DigitCanvasProps>(
    ({ isLoading = false, onInference, onPixelsChange }, ref) => {
        const canvasRef = useRef<HTMLCanvasElement>(null);
        const requestRef = useRef<number>();

        // State for pixel values [0..1]
        const valuesRef = useRef<Float32Array>(new Float32Array(ROWS * COLS));
        const isDrawing = useRef(false);
        const activeMode = useRef<'draw' | 'erase'>('draw');

        // Brush settings from reference
        const brush = useRef({
            drawRadius: 1.2,
            eraseRadius: 1.2,
            drawStrength: 0.85,
            eraseStrength: 0.8,
            softness: 0.5,
        });

        // Initialize canvas
        useEffect(() => {
            const canvas = canvasRef.current;
            if (!canvas) return;

            // Set canvas resolution to match our grid visualizer
            canvas.width = COLS * CELL_SIZE;
            canvas.height = ROWS * CELL_SIZE;

            renderCanvas();

            return () => {
                if (requestRef.current) cancelAnimationFrame(requestRef.current);
            };
        }, []);

        useImperativeHandle(ref, () => ({
            getPixels: () => Float32Array.from(valuesRef.current),
            clear: handleClear,
            canvas: canvasRef.current
        }));

        const renderCanvas = () => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            // Clear background
            ctx.fillStyle = 'rgba(10, 16, 30, 1)'; // Deep dark blue background
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const values = valuesRef.current;

            // Draw cells
            for (let i = 0; i < values.length; i++) {
                const value = values[i];
                const row = Math.floor(i / COLS);
                const col = i % COLS;
                const x = col * CELL_SIZE;
                const y = row * CELL_SIZE;

                // Gap simulation: Draw slightly smaller than cell size
                const gap = 1;
                const drawSize = CELL_SIZE - gap;

                if (value <= 0) {
                    // Empty cell visual
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
                    ctx.fillRect(x + gap / 2, y + gap / 2, drawSize, drawSize);
                    continue;
                }

                // Active cell visual (HSL logic from reference)
                const hue = 180 - value * 70; // 0=Cyan(180), 1=Blue-ish
                const saturation = 70 + value * 25;
                const lightness = 25 + value * 40;
                ctx.fillStyle = `hsl(${hue.toFixed(0)}, ${saturation.toFixed(0)}%, ${lightness.toFixed(0)}%)`;

                ctx.fillRect(x + gap / 2, y + gap / 2, drawSize, drawSize);
            }
        };

        const applyBrush = (centerRow: number, centerCol: number, erase: boolean) => {
            const b = brush.current;
            const radius = erase ? b.eraseRadius : b.drawRadius;
            const strength = erase ? -b.eraseStrength : b.drawStrength;
            const softness = clamp(b.softness ?? 0.5, 0, 0.95);
            const span = Math.ceil(radius);

            let modified = false;

            for (let row = centerRow - span; row <= centerRow + span; row += 1) {
                if (row < 0 || row >= ROWS) continue;
                for (let col = centerCol - span; col <= centerCol + span; col += 1) {
                    if (col < 0 || col >= COLS) continue;

                    const distance = Math.hypot(row - centerRow, col - centerCol);
                    if (distance > radius) continue;

                    const falloff = 1 - distance / radius;
                    if (falloff <= 0) continue;

                    const influence = Math.pow(falloff, 1 + softness * 2);
                    const delta = strength * influence;

                    if (Math.abs(delta) < 1e-3) continue;

                    const cellIndex = row * COLS + col;
                    const current = valuesRef.current[cellIndex];
                    const nextValue = clamp(current + delta, 0, 1);

                    if (nextValue !== current) {
                        valuesRef.current[cellIndex] = nextValue;
                        modified = true;
                    }
                }
            }
            return modified;
        };

        const handlePointer = (e: React.MouseEvent<HTMLCanvasElement>) => {
            const canvas = canvasRef.current;
            if (!canvas) return;

            const rect = canvas.getBoundingClientRect();
            // Calculate grid coordinates
            const x = (e.clientX - rect.left) * (canvas.width / rect.width);
            const y = (e.clientY - rect.top) * (canvas.height / rect.height);

            const col = Math.floor(x / CELL_SIZE);
            const row = Math.floor(y / CELL_SIZE);

            if (col >= 0 && col < COLS && row >= 0 && row < ROWS) {
                const changed = applyBrush(row, col, activeMode.current === 'erase');
                if (changed) {
                    renderCanvas();
                }
            }
        };

        const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
            e.preventDefault();
            if (isLoading) return;

            // Right click or button 2 for erase
            const isErase = e.button === 2 || e.buttons === 2;
            activeMode.current = isErase ? 'erase' : 'draw';
            isDrawing.current = true;

            handlePointer(e);
        };

        const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
            if (!isDrawing.current || isLoading) return;
            handlePointer(e);
        };

        const handleMouseUp = () => {
            if (isDrawing.current) {
                isDrawing.current = false;
                // Trigger inference on stroke end
                if (onInference) onInference();
                if (onPixelsChange) onPixelsChange(Float32Array.from(valuesRef.current));
            }
        };

        const handleMouseLeave = () => {
            if (isDrawing.current) {
                isDrawing.current = false;
                if (onInference) onInference();
            }
        };

        const handleClear = () => {
            valuesRef.current.fill(0);
            renderCanvas();
            if (onPixelsChange) onPixelsChange(Float32Array.from(valuesRef.current));
            if (onInference) onInference();
        };

        return (
            <div className="space-y-4">
                <div className="relative bg-viz-grid-bg rounded-lg overflow-hidden border border-viz-panel-border/30 shadow-inner">
                    <canvas
                        ref={canvasRef}
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onMouseLeave={handleMouseLeave}
                        onContextMenu={(e) => e.preventDefault()}
                        style={{
                            width: '100%',
                            height: 'auto',
                            cursor: 'crosshair',
                            touchAction: 'none',
                            maxWidth: '100%',
                            imageRendering: 'pixelated'
                        }}
                    />
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={handleClear}
                        disabled={isLoading}
                        className="flex-1 px-4 py-2 border border-viz-panel-border bg-viz-panel-bg/50 hover:bg-viz-panel-border/20 text-white font-semibold rounded-lg transition backdrop-blur-sm"
                    >
                        Clear
                    </button>
                    {/* Placeholder for future brushes or controls */}
                </div>

                {isLoading && (
                    <div className="flex items-center justify-center space-x-2 text-slate-400">
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent" />
                        <span className="text-sm">Neural Network is processing...</span>
                    </div>
                )}
            </div>
        );
    }
);

DigitCanvas.displayName = 'DigitCanvas';
