# Visualization Improvement Plan (Deep Analysis of cnn-explainer)

This document outlines the technical tasks required to upgrade our 3D CNN Visualizer to match the interactive quality of the Poloclub CNN Explainer, adapted for our Three.js environment.

## 1. Network Layout & "Exploded" View
**Concept:** Instead of a simple linear spacing, we need a layout that handles the 3D stacking of feature maps cleanly, ensuring connections don't clip through meshes.
*   **TODO:**
    *   [x] Refactor `NeuralNetwork3D.tsx` to handle "grid" vs "stack" modes.
        *   *Reference:* `cnn-explainer` uses a grid (x=layer, y=channel).
        *   *Action:* Refine the current `ARCHITECTURE` calculation to specific X/Y/Z coordinates for every single feature map center.
    *   [x] Implement "Feature Map Grouping".
        *   Each layer should be a distinct `Three.Group` that can be moved independently (useful for the "Expand" view later).

## 2. Connections (The "Flow")
**Concept:** The static lines are okay, but `cnn-explainer` uses Bezier curves that suggest flow.
*   **TODO:**
    *   [ ] Replace `THREE.LineSegments` (straight lines) with `THREE.CatmullRomCurve3` or `CubicBezierCurve3`.
    *   [ ] **Optimization:** Using thousands of TubeGeometries is too heavy.
        *   *Action:* Use `THREE.InstancedMesh` with a custom `TubeGeometry`, or a custom Shader on a simple Line that applies a curve function in the vertex shader.
    *   [ ] **Animation:** Add a `time` uniform to the connection shader to animate a "pulse" or dashed line moving from Layer N to N+1.

## 3. Interactive Receptive Fields (The "Magic" Feature)
**Concept:** Hovering a pixel on Layer N should highlight the source pixels on Layer N-1.
*   **TODO:**
    *   [x] **Raycaster Setup:** Implement precise Raycasting on the Feature Map textues/planes.
    *   [x] **Math Port:** Implement the reverse-convolution logic:
        ```typescript
        // Calculate input bounding box for a given output pixel (x,y)
        const startX = outX * stride - padding;
        const width = kernelSize;
        ```
    *   [x] **Visual Feedback:**
        *   Create a "Ghost Cursor" (wireframe box) on the *previous* layer that moves as you hover the *current* layer.
        *   Draw a frustum (pyramid lines) connecting the hovered pixel to the source patch.

## 4. Intermediate "Detailed" View
**Concept:** Clicking a layer should split the view to show the specific kernel operation.
*   **TODO:**
    *   [ ] **Camera Transition:** Use `tween.js` (or simple lerp) to move the camera from "Overview" (side view) to "Detail" (close up front-view) of a specific layer.
    *   [ ] **Layer Spacing:** When a layer is clicked, drastically increase the `layerSpacing` on either side of it to make room for the kernel visuals.
    *   [ ] **Kernel Visualization:** Render the actual 3x3 kernel weights as a small grid floating between the layers.

## 5. Output / Softmax Visualization
**Concept:** The final dense layer needs to clearly show probability bars.
*   **TODO:**
    *   [ ] Replace the generic box voxels for the standard `Output` layer with 3D Bar Charts.
    *   [ ] Add text labels (0-9) hovering above each bar.
    *   [ ] Color code the bars: Gray for low prob, Bright Blue/Green for winning class.

## 6. Project Structure Refactoring
*   **TODO:**
    *   [ ] Extract `computeReceptiveField` to `lib/tf/mathUtils.ts`.
    *   [ ] Create specific component files for `LayerConnections.tsx` and `LayerMeshes.tsx` to clean up the main file.
