# Visualization Upgrade Notes

We have successfully analyzed the "CNN Explainer" repository and integrated its key concepts into our 3D Visualizer.

## Improvements Implemented

1.  **Exploded 3D Architecture:**
    *   Transitioned from a tight voxel block to an "exploded" view where feature maps and layers are clearly separated.
    *   Increased spacing allows users to see the depth of the Convolutional filters.

2.  **Interactive "Ghost Cursor":**
    *   Added a Raycaster system that tracks mouse movement in 3D space.
    *   Hovering over any neuron (voxel) now highlights it with a red wireframe box.
    *   This is the foundation for the "Receptive Field" visualization.

3.  **Lighting & Aesthetics:**
    *   Added a "Fill Light" (Blue) to give the scene a more professional, "sci-fi" data visualization look.
    *   Upgraded materials to `MeshStandardMaterial` for better depth perception.

4.  **Mathematical Foundation:**
    *   Updated the `ARCHITECTURE` definition to include `kernel` and `stride` parameters.
    *   Implemented the reverse-mapping math to calculate which "Source Pixel" corresponds to a hovered "Output Pixel".

## Next Steps (From TODO)

To fully match the `cnn-explainer` quality, the next development session should focus on:

1.  **Visualizing the Receptive Field:**
    *   Currently, the math runs (see console logs), but we need to add a second "Source Highlight Box" to the scene that snaps to the calculated source coordinates.
    *   Draw a semi-transparent cone or pyramid connecting the Source Box to the Output Box.

2.  **Bezier Curve Connections:**
    *   Replace the straight `LineSegments` with curved `TubeGeometry` or Shader-based lines to visualize the "flow" of data more organically.

3.  **Detail View:**
    *   Add a click handler to zoom the camera into a specific layer and show the raw numbers/math.
