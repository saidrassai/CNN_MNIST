import { useCallback, useEffect, useState } from 'react';
import { LoadedModel } from '@/types/model';
import { loadEpochModel, preloadAdjacentEpochs } from '@/lib/tf/modelLoader';

/**
 * Hook for loading and managing CNN models
 */
export function useModelLoader(epoch: number) {
    const [model, setModel] = useState<LoadedModel | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadModel = useCallback(async () => {
        try {
            setIsLoading(true);
            setError(null);

            const loaded = await loadEpochModel(epoch);
            setModel(loaded);

            // Preload adjacent epochs in background
            preloadAdjacentEpochs(epoch);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to load model';
            setError(message);
            console.error(message);
        } finally {
            setIsLoading(false);
        }
    }, [epoch]);

    useEffect(() => {
        loadModel();
    }, [loadModel]);

    return { model, isLoading, error };
}

/**
 * Hook for managing drawing canvas state
 */
export function useCanvasDrawing(canvasRef: React.RefObject<HTMLCanvasElement>) {
    const [isDrawing, setIsDrawing] = useState(false);

    const startDrawing = useCallback((e: MouseEvent | React.MouseEvent) => {
        if (!canvasRef.current) return;

        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const ctx = canvas.getContext('2d');

        if (!ctx) return;

        const x = (e.clientX || (e as any).touches?.[0]?.clientX || 0) - rect.left;
        const y = (e.clientY || (e as any).touches?.[0]?.clientY || 0) - rect.top;

        ctx.beginPath();
        ctx.moveTo(x, y);
        setIsDrawing(true);
    }, [canvasRef]);

    const draw = useCallback((e: MouseEvent | React.MouseEvent) => {
        if (!isDrawing || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const ctx = canvas.getContext('2d');

        if (!ctx) return;

        const x = (e.clientX || (e as any).touches?.[0]?.clientX || 0) - rect.left;
        const y = (e.clientY || (e as any).touches?.[0]?.clientY || 0) - rect.top;

        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';

        ctx.lineTo(x, y);
        ctx.stroke();
    }, [isDrawing, canvasRef]);

    const stopDrawing = useCallback(() => {
        setIsDrawing(false);
    }, []);

    const clearCanvas = useCallback(() => {
        if (!canvasRef.current) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        if (ctx) {
            ctx.fillStyle = 'rgba(30, 41, 59, 1)'; // Dark background
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
    }, [canvasRef]);

    return { startDrawing, draw, stopDrawing, clearCanvas, isDrawing };
}

/**
 * Hook for extracting pixel data from canvas
 */
export function useCanvasPixels(canvasRef: React.RefObject<HTMLCanvasElement>) {
    const getPixels = useCallback((): Float32Array => {
        if (!canvasRef.current) {
            return new Float32Array(28 * 28);
        }

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
            return new Float32Array(28 * 28);
        }

        // Get canvas pixel data
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        // Convert to grayscale and normalize to [0, 1]
        const pixels = new Float32Array(28 * 28);

        for (let i = 0; i < 28 * 28; i++) {
            // Each pixel has RGBA (4 values)
            const r = data[i * 4];
            const g = data[i * 4 + 1];
            const b = data[i * 4 + 2];

            // Convert to grayscale
            const gray = (r + g + b) / 3 / 255;
            pixels[i] = gray;
        }

        return pixels;
    }, [canvasRef]);

    return { getPixels };
}

/**
 * Hook for timeline management
 */
export function useTimeline(maxEpochs: number) {
    const [currentEpoch, setCurrentEpoch] = useState(maxEpochs - 1);
    const [isAutoPlay, setIsAutoPlay] = useState(false);

    useEffect(() => {
        if (!isAutoPlay) return;

        const interval = setInterval(() => {
            setCurrentEpoch((prev) => (prev === maxEpochs - 1 ? 0 : prev + 1));
        }, 500); // 500ms per frame

        return () => clearInterval(interval);
    }, [isAutoPlay, maxEpochs]);

    return { currentEpoch, setCurrentEpoch, isAutoPlay, setIsAutoPlay };
}
