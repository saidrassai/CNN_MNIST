import { ColorMap, HeatmapData } from '@/types/visualization';

/**
 * Normalize activation data to [0, 1] range
 */
export function normalizeActivations(data: Float32Array): HeatmapData {
    let min = Infinity;
    let max = -Infinity;

    // Find min/max
    for (let i = 0; i < data.length; i++) {
        const val = data[i];
        if (val < min) min = val;
        if (val > max) max = val;
    }

    // Prevent division by zero
    const range = max - min || 1;

    const normalized = new Float32Array(data.length);
    for (let i = 0; i < data.length; i++) {
        normalized[i] = (data[i] - min) / range;
    }

    return {
        data: normalized,
        min,
        max,
        width: 0,
        height: 0,
        channels: 0,
    };
}

/**
 * Render heatmap for feature map
 */
export function renderFeatureMapHeatmap(
    ctx: CanvasRenderingContext2D,
    _activations: Float32Array,
    height: number,
    width: number,
    cellSize: number,
    colorMap: ColorMap,
    normalization: HeatmapData,
): void {
    const imageData = ctx.createImageData(width * cellSize, height * cellSize);
    const data = imageData.data;

    // Draw each cell
    for (let h = 0; h < height; h++) {
        for (let w = 0; w < width; w++) {
            const activationIndex = h * width + w;
            const value = normalization.data[activationIndex];
            const rgb = colorMap.getColor(value);

            // Draw cellSize × cellSize cell
            for (let ch = 0; ch < cellSize; ch++) {
                for (let cw = 0; cw < cellSize; cw++) {
                    const canvasX = w * cellSize + cw;
                    const canvasY = h * cellSize + ch;
                    const pixIdx = (canvasY * width * cellSize + canvasX) * 4;

                    data[pixIdx] = rgb.r;       // R
                    data[pixIdx + 1] = rgb.g;   // G
                    data[pixIdx + 2] = rgb.b;   // B
                    data[pixIdx + 3] = 255;     // A
                }
            }
        }
    }

    ctx.putImageData(imageData, 0, 0);
}

/**
 * Render with grid overlay
 */
export function renderFeatureMapWithGrid(
    ctx: CanvasRenderingContext2D,
    _activations: Float32Array,
    height: number,
    width: number,
    cellSize: number,
    colorMap: ColorMap,
    normalization: HeatmapData,
    gridColor: string = 'rgba(0, 0, 0, 0.1)',
): void {
    // Render heatmap
    renderFeatureMapHeatmap(ctx, _activations, height, width, cellSize, colorMap, normalization);

    // Draw grid
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 0.5;

    for (let h = 0; h <= height; h++) {
        const y = h * cellSize;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width * cellSize, y);
        ctx.stroke();
    }

    for (let w = 0; w <= width; w++) {
        const x = w * cellSize;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height * cellSize);
        ctx.stroke();
    }
}

/**
 * Create composite view of multiple feature maps
 */
export function createFeatureMapGrid(
    ctx: CanvasRenderingContext2D,
    allActivations: Float32Array[],
    height: number,
    width: number,
    cellSize: number,
    colorMap: ColorMap,
    gridCols: number = 4,
): void {
    const numMaps = allActivations.length;

    for (let i = 0; i < numMaps; i++) {
        const row = Math.floor(i / gridCols);
        const col = i % gridCols;

        const x = col * (width * cellSize + 10);
        const y = row * (height * cellSize + 10);

        ctx.save();
        ctx.translate(x, y);

        const normalization = normalizeActivations(allActivations[i]);
        renderFeatureMapWithGrid(
            ctx,
            allActivations[i],
            height,
            width,
            cellSize,
            colorMap,
            normalization,
            'rgba(200, 200, 200, 0.2)',
        );

        // Draw border
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, 0, width * cellSize, height * cellSize);

        // Draw label
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.font = '12px monospace';
        ctx.fillText(`Map ${i}`, 5, -5);

        ctx.restore();
    }
}

/**
 * Render activation statistics overlay
 */
export function renderActivationStats(
    ctx: CanvasRenderingContext2D,
    normalization: HeatmapData,
    x: number = 10,
    y: number = 20,
): void {
    const stats = {
        min: normalization.min.toFixed(4),
        max: normalization.max.toFixed(4),
        range: (normalization.max - normalization.min).toFixed(4),
    };

    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.font = 'bold 12px monospace';

    ctx.fillText(`Min: ${stats.min}`, x, y);
    ctx.fillText(`Max: ${stats.max}`, x, y + 20);
    ctx.fillText(`Range: ${stats.range}`, x, y + 40);
}
