'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { LayersModel } from '@tensorflow/tfjs';
import { ActivationData } from '@/types/model';

// --- Configuration ---
const CONFIG = {
    layerSpacing: 35, // Increased spacing for connections
    voxelSize: 0.8,
    voxelGap: 0.2,
    denseGap: 0.8, // Larger gap for dense layer neurons
    featureMapGap: 2.0, // Increased gap for clarity
    activeColor: new THREE.Color(0x4da6ff), // Bright Blue
    baseColor: new THREE.Color(0x1e293b),   // Dark Slate
    connectionColor: 0x64748b,
    connectionOpacity: 0.15,
};

interface NeuralNetwork3DProps {
    model: LayersModel | null;
    activations: ActivationData | null;
    inputPixels?: Float32Array | null;
}

// Student Architecture Definition based on mnist_distillation_students.ipynb
const ARCHITECTURE = [
    { id: 'input', type: 'input', shape: [28, 28, 1], name: 'Input', kernel: 0, stride: 0 },
    { id: 'conv1', type: 'conv2d', shape: [26, 26, 16], name: 'Conv1 (16)', kernel: 3, stride: 1 },
    { id: 'pool1', type: 'maxpool', shape: [13, 13, 16], name: 'Pool1 (16)', kernel: 2, stride: 2 },
    { id: 'conv2', type: 'conv2d', shape: [11, 11, 32], name: 'Conv2 (32)', kernel: 3, stride: 1 },
    { id: 'pool2', type: 'maxpool', shape: [5, 5, 32], name: 'Pool2 (32)', kernel: 2, stride: 2 },
    { id: 'flatten', type: 'flatten', shape: [20, 40, 1], name: 'Flatten', kernel: 0, stride: 0 },
    { id: 'dense', type: 'dense', shape: [64, 1, 1], name: 'Dense', kernel: 0, stride: 0 }, // Changed to 1D vertical column
    { id: 'output', type: 'output', shape: [10, 1, 1], name: 'Output', kernel: 0, stride: 0 }, // Changed to 1D vertical column
];

export function NeuralNetwork3D({ activations, inputPixels }: NeuralNetwork3DProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const meshesRef = useRef<Map<string, THREE.InstancedMesh>>(new Map());
    const labelsRef = useRef<THREE.Group | null>(null);
    const linesRef = useRef<THREE.LineSegments | null>(null);
    const highlightBoxRef = useRef<THREE.LineSegments | null>(null);
    const sourceHighlightBoxRef = useRef<THREE.LineSegments | null>(null);
    const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
    const mouseRef = useRef<THREE.Vector2>(new THREE.Vector2());
    const animationFrameRef = useRef<number>();

    // Store layer geometric info for raycasting lookup
    const layerGeoRef = useRef<Map<string, any>>(new Map());

    // --- 1. Initialize Scene ---
    useEffect(() => {
        if (!containerRef.current) return;

        // Scene
        const scene = new THREE.Scene();

        // Camera
        const width = containerRef.current.clientWidth;
        const height = containerRef.current.clientHeight;
        const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 3000);
        camera.position.set(60, 40, 120);

        // Renderer
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(width, height);
        renderer.setPixelRatio(window.devicePixelRatio);
        renderer.setClearColor(0x000000, 0); // Transparent
        containerRef.current.appendChild(renderer.domElement);

        // Controls
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;

        // Lights
        const ambLight = new THREE.AmbientLight(0xffffff, 0.5);
        scene.add(ambLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
        dirLight.position.set(50, 100, 50);
        scene.add(dirLight);

        const fillLight = new THREE.DirectionalLight(0x4da6ff, 0.3); // Blue fill 
        fillLight.position.set(-50, 0, 50);
        scene.add(fillLight);

        // Highlight Box (Ghost Cursor)
        const highlightGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
        const highlightMat = new THREE.LineBasicMaterial({ color: 0xff0000, linewidth: 2 });
        const highlightBox = new THREE.LineSegments(highlightGeo, highlightMat);
        highlightBox.visible = false;
        scene.add(highlightBox);
        highlightBoxRef.current = highlightBox;

        // Source Highlight Box (Receptive Field)
        const sourceHighlightGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
        const sourceHighlightMat = new THREE.LineBasicMaterial({ color: 0x00ff00, linewidth: 2 }); // Green for source
        const sourceHighlightBox = new THREE.LineSegments(sourceHighlightGeo, sourceHighlightMat);
        sourceHighlightBox.visible = false;
        scene.add(sourceHighlightBox);
        sourceHighlightBoxRef.current = sourceHighlightBox;

        // Save Refs
        sceneRef.current = scene;
        cameraRef.current = camera;
        rendererRef.current = renderer;
        controlsRef.current = controls;

        const animate = () => {
            animationFrameRef.current = requestAnimationFrame(animate);
            controls.update();

            // Raycasting logic
            if (highlightBoxRef.current) highlightBoxRef.current.visible = false;
            if (sourceHighlightBoxRef.current) sourceHighlightBoxRef.current.visible = false;

            // Check intersections with all layer meshes
            const layersToCheck: THREE.Intersection[] = [];
            meshesRef.current.forEach((mesh) => {
                const intersects = raycasterRef.current.intersectObject(mesh);
                if (intersects.length > 0) {
                    layersToCheck.push({ ...intersects[0], object: mesh });
                }
            });

            if (layersToCheck.length > 0) {
                // Sort by distance
                layersToCheck.sort((a, b) => a.distance - b.distance);
                const hit = layersToCheck[0];
                const mesh = hit.object as THREE.InstancedMesh;
                const instanceId = hit.instanceId;

                // Find which layer this mesh belongs to
                let hitLayerId = '';
                meshesRef.current.forEach((m, id) => { if (m === mesh) hitLayerId = id; });

                if (instanceId !== undefined && hitLayerId && highlightBoxRef.current) {
                    // Position highlight box at voxel
                    const matrix = new THREE.Matrix4();
                    mesh.getMatrixAt(instanceId, matrix);
                    const position = new THREE.Vector3();
                    position.setFromMatrixPosition(matrix);

                    highlightBoxRef.current.position.copy(position);
                    highlightBoxRef.current.scale.set(CONFIG.voxelSize, CONFIG.voxelSize, CONFIG.voxelSize);
                    highlightBoxRef.current.visible = true;

                    // Decipher instanceId to (row, col, depth)
                    const geo = layerGeoRef.current.get(hitLayerId);
                    if (geo) {
                        const { W, H } = geo;
                        const rem = instanceId % (W * H);
                        const row = Math.floor(rem / W);
                        const col = rem % W;

                        const layerIndex = ARCHITECTURE.findIndex(l => l.id === hitLayerId);

                        // Show Receptive Field
                        if (layerIndex > 0 && sourceHighlightBoxRef.current) {
                            const layerDef = ARCHITECTURE[layerIndex];
                            const prevDef = ARCHITECTURE[layerIndex - 1];

                            // 1. Calculate center of receptive field
                            const r_center = row * layerDef.stride + Math.floor(layerDef.kernel / 2);
                            const c_center = col * layerDef.stride + Math.floor(layerDef.kernel / 2);

                            // 2. Find previous layer geometry
                            const prevGeo = layerGeoRef.current.get(prevDef.id);
                            const prevMesh = meshesRef.current.get(prevDef.id);

                            if (prevGeo && prevMesh) {
                                // 3. Clamp to bounds
                                const validR = Math.max(0, Math.min(r_center, prevGeo.H - 1));
                                const validC = Math.max(0, Math.min(c_center, prevGeo.W - 1));

                                // 4. Calculate local Y/Z in the previous layer group (assuming first map d=0)
                                const y = ((prevGeo.H - 1 - validR) - (prevGeo.H - 1) / 2) * (CONFIG.voxelSize + CONFIG.voxelGap);
                                const z = (validC - (prevGeo.W - 1) / 2) * (CONFIG.voxelSize + CONFIG.voxelGap);

                                // 5. Recover X position from first instance
                                const dummyMat = new THREE.Matrix4();
                                prevMesh.getMatrixAt(0, dummyMat);
                                const anchorPos = new THREE.Vector3();
                                anchorPos.setFromMatrixPosition(dummyMat);

                                // 6. Apply offset for Map 0
                                const groupOffsetY = prevGeo.groupOffsetYBase;
                                const groupOffsetZ = prevGeo.groupOffsetZBase;

                                sourceHighlightBoxRef.current.position.set(
                                    anchorPos.x, // All instances share same X plane roughly
                                    y + groupOffsetY,
                                    z + groupOffsetZ
                                );

                                // Scale box to Kernel Size
                                const kSize = layerDef.kernel;
                                if (kSize > 0) {
                                    const size = kSize * CONFIG.voxelSize + (kSize - 1) * CONFIG.voxelGap;
                                    // Scale: X=Thickness(1), Y=Height, Z=Width
                                    sourceHighlightBoxRef.current.scale.set(CONFIG.voxelSize, size, size);
                                } else {
                                    sourceHighlightBoxRef.current.scale.set(CONFIG.voxelSize, CONFIG.voxelSize, CONFIG.voxelSize);
                                }

                                sourceHighlightBoxRef.current.visible = true;
                            }
                        }
                    }
                }
            }

            renderer.render(scene, camera);
        };
        animate();

        const handleResize = () => {
            if (!containerRef.current || !camera || !renderer) return;
            const w = containerRef.current.clientWidth;
            const h = containerRef.current.clientHeight;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
        };

        const onMouseMove = (event: MouseEvent) => {
            if (!containerRef.current) return;
            const rect = containerRef.current.getBoundingClientRect();
            mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        };

        window.addEventListener('resize', handleResize);
        containerRef.current.addEventListener('mousemove', onMouseMove);

        return () => {
            window.removeEventListener('resize', handleResize);
            if (containerRef.current) {
                containerRef.current.removeEventListener('mousemove', onMouseMove);
            }
            cancelAnimationFrame(animationFrameRef.current!);
            if (renderer.domElement && containerRef.current) {
                containerRef.current.removeChild(renderer.domElement);
            }
            renderer.dispose();
        };
    }, []);

    // --- 2. Build Meshes & Connections ---
    useEffect(() => {
        const scene = sceneRef.current;
        if (!scene) return;

        // Clean up
        meshesRef.current.forEach(mesh => scene.remove(mesh));
        meshesRef.current.clear();
        if (linesRef.current) {
            scene.remove(linesRef.current);
            linesRef.current.geometry.dispose();
            (linesRef.current.material as THREE.Material).dispose();
            linesRef.current = null;
        }
        if (labelsRef.current) {
            scene.remove(labelsRef.current);
            labelsRef.current = null;
        }

        const boxGeo = new THREE.BoxGeometry(CONFIG.voxelSize, CONFIG.voxelSize, CONFIG.voxelSize);
        const sphereGeo = new THREE.SphereGeometry(CONFIG.voxelSize / 1.5, 16, 16);

        const material = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.4,
            metalness: 0.1
        });

        // Setup Labels group
        const labelGroup = new THREE.Group();
        scene.add(labelGroup);
        labelsRef.current = labelGroup;

        // Helper to load texture for text sprites
        const createTextSprite = (text: string, scale: number = 2) => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.font = 'Bold 48px Arial';
                const width = ctx.measureText(text).width;
                canvas.width = Math.ceil(width) + 10;
                canvas.height = 50;
                ctx.font = 'Bold 48px Arial';
                ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
                ctx.fillText(text, 5, 40);
            }
            const texture = new THREE.CanvasTexture(canvas);
            const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
            const sprite = new THREE.Sprite(spriteMat);
            const aspect = canvas.width / canvas.height;
            sprite.scale.set(scale * aspect, scale, 1);
            return sprite;
        };

        let currentX = -100;
        // Store explicit positions of all nodes for dense connections
        const nodePositions = new Map<string, THREE.Vector3[]>();
        const layerPositions: { id: string, bounds: { minY: number, maxY: number, minZ: number, maxZ: number }, x: number, type: string }[] = [];

        // Build Layers
        ARCHITECTURE.forEach((layer) => {
            const [H, W, D] = layer.shape;
            const count = H * W * D;
            const isDense = layer.type === 'dense' || layer.type === 'output';

            const geometry = isDense ? sphereGeo : boxGeo;
            const mesh = new THREE.InstancedMesh(geometry, material, count);
            mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
            mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);

            const dummy = new THREE.Object3D();
            const color = new THREE.Color(CONFIG.baseColor);

            const mapCols = Math.ceil(Math.sqrt(D));
            const mapRows = Math.ceil(D / mapCols);
            const totalMapH = H * (CONFIG.voxelSize + CONFIG.voxelGap);
            const totalMapW = W * (CONFIG.voxelSize + CONFIG.voxelGap);

            // Special handling for 1D Dense/Output layers
            let groupOffsetYBase = 0;
            let groupOffsetZBase = 0;
            const currentLayerNodes: THREE.Vector3[] = [];

            if (isDense) {
                const gap = layer.type === 'output' ? CONFIG.denseGap * 2 : CONFIG.denseGap;
                // Center vertically based on number of neurons
                const totalH = count * (CONFIG.voxelSize + gap);
                groupOffsetYBase = -(totalH / 2);
                groupOffsetZBase = 0;
            } else {
                groupOffsetYBase = -(mapRows - 1) / 2 * (totalMapH + CONFIG.featureMapGap);
                groupOffsetZBase = -(mapCols - 1) / 2 * (totalMapW + CONFIG.featureMapGap);
            }

            // Store info for raycaster decoding
            layerGeoRef.current.set(layer.id, {
                H, W, D,
                mapCols, mapRows,
                totalMapH, totalMapW,
                groupOffsetYBase,
                groupOffsetZBase
            });

            const layerHeight = isDense
                ? count * (CONFIG.voxelSize + (layer.type === 'output' ? CONFIG.denseGap * 2 : CONFIG.denseGap))
                : mapRows * (totalMapH + CONFIG.featureMapGap);

            const layerWidth = isDense
                ? CONFIG.voxelSize
                : mapCols * (totalMapW + CONFIG.featureMapGap);

            const bounds = {
                minY: -layerHeight / 2,
                maxY: layerHeight / 2,
                minZ: -layerWidth / 2,
                maxZ: layerWidth / 2
            };
            layerPositions.push({ id: layer.id, bounds, x: currentX, type: layer.type });

            let idx = 0;

            // Logic for Dense/Output (Vertical Stack) vs Feature Maps (Grid)
            if (isDense) {
                const gap = layer.type === 'output' ? CONFIG.denseGap * 2 : CONFIG.denseGap;
                for (let i = 0; i < count; i++) {
                    // Invert Y so 0 is top
                    const y = ((count - 1 - i) * (CONFIG.voxelSize + gap)) + groupOffsetYBase;
                    const z = 0;
                    dummy.position.set(currentX, y, z);
                    dummy.updateMatrix();
                    mesh.setMatrixAt(idx, dummy.matrix);
                    mesh.setColorAt(idx, color);

                    currentLayerNodes.push(new THREE.Vector3(currentX, y, z));

                    // Add Labels for Output
                    if (layer.type === 'output') {
                        const sprite = createTextSprite(i.toString(), 2.5);
                        sprite.position.set(currentX + 3, y, z);
                        labelGroup.add(sprite);
                    }
                    idx++;
                }
            }
            // Standard Conv/Pool/Flatten Layout
            else {
                for (let d = 0; d < D; d++) {
                    const mapRow = Math.floor(d / mapCols);
                    const mapCol = d % mapCols;

                    const groupOffsetY = (mapRow - (mapRows - 1) / 2) * (totalMapH + CONFIG.featureMapGap);
                    const groupOffsetZ = (mapCol - (mapCols - 1) / 2) * (totalMapW + CONFIG.featureMapGap);

                    for (let r = 0; r < H; r++) {
                        for (let c = 0; c < W; c++) {
                            const y = ((H - 1 - r) - (H - 1) / 2) * (CONFIG.voxelSize + CONFIG.voxelGap);
                            const z = (c - (W - 1) / 2) * (CONFIG.voxelSize + CONFIG.voxelGap);

                            dummy.position.set(currentX, y + groupOffsetY, z + groupOffsetZ);
                            dummy.updateMatrix();
                            mesh.setMatrixAt(idx, dummy.matrix);
                            mesh.setColorAt(idx, color);

                            // Only store corners for the Flatten layer to save memory/lines
                            if (layer.type === 'flatten') {
                                // Store corners and center for connectivity
                                if ((r === 0 && c === 0) || (r === 0 && c === W - 1) || (r === H - 1 && c === 0) || (r === H - 1 && c === W - 1) || (r === Math.floor(H / 2) && c === Math.floor(W / 2))) {
                                    currentLayerNodes.push(new THREE.Vector3(currentX, y + groupOffsetY, z + groupOffsetZ));
                                }
                            }
                            idx++;
                        }
                    }
                }
            }

            nodePositions.set(layer.id, currentLayerNodes);

            mesh.instanceMatrix.needsUpdate = true;
            if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

            scene.add(mesh);
            meshesRef.current.set(layer.id, mesh);

            currentX += CONFIG.layerSpacing;
        });

        // Build Connections (Lines)
        const linePoints: number[] = [];

        for (let i = 0; i < layerPositions.length - 1; i++) {
            const curr = layerPositions[i];
            const next = layerPositions[i + 1];

            // 1. Dense -> Output: Fully Connected Mesh
            if (curr.type === 'dense' && next.type === 'output') {
                const currNodes = nodePositions.get(curr.id) || [];
                const nextNodes = nodePositions.get(next.id) || [];

                currNodes.forEach(cNode => {
                    nextNodes.forEach(nNode => {
                        linePoints.push(cNode.x, cNode.y, cNode.z);
                        linePoints.push(nNode.x, nNode.y, nNode.z);
                    });
                });
            }
            // 2. Flatten -> Dense: "Fan In" from corners/center
            else if (curr.type === 'flatten' && next.type === 'dense') {
                const currNodes = nodePositions.get(curr.id) || []; // These are just the corners we saved
                const nextNodes = nodePositions.get(next.id) || [];

                currNodes.forEach(cNode => {
                    nextNodes.forEach(nNode => {
                        linePoints.push(cNode.x, cNode.y, cNode.z);
                        linePoints.push(nNode.x, nNode.y, nNode.z);
                    });
                });

                // Add bounding box lines too for structure
                // ... (standard bounding box logic below will handle if we don't break/continue)
            }
            // 3. Standard Bounding Box Flow
            else {
                // Connect corners to visualize flow between layers
                const corners = [
                    [curr.bounds.minY, curr.bounds.minZ],
                    [curr.bounds.minY, curr.bounds.maxZ],
                    [curr.bounds.maxY, curr.bounds.minZ],
                    [curr.bounds.maxY, curr.bounds.maxZ]
                ];

                const nextCorners = [
                    [next.bounds.minY, next.bounds.minZ],
                    [next.bounds.minY, next.bounds.maxZ],
                    [next.bounds.maxY, next.bounds.minZ],
                    [next.bounds.maxY, next.bounds.maxZ]
                ];

                corners.forEach((c, idx) => {
                    linePoints.push(curr.x + CONFIG.voxelSize, c[0], c[1]);
                    linePoints.push(next.x - CONFIG.voxelSize, nextCorners[idx][0], nextCorners[idx][1]);
                });
            }
        }

        const lineGeo = new THREE.BufferGeometry();
        lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePoints, 3));

        const lineMat = new THREE.LineBasicMaterial({
            color: CONFIG.connectionColor,
            transparent: true,
            opacity: CONFIG.connectionOpacity,
            depthWrite: false
        });

        const lines = new THREE.LineSegments(lineGeo, lineMat);
        scene.add(lines);
        linesRef.current = lines;

    }, []);

    // --- 3. Update Activations ---
    useEffect(() => {
        if (!activations) return;

        const updateMeshColors = (layerId: string, data: Float32Array | undefined) => {
            const mesh = meshesRef.current.get(layerId);
            if (!mesh || !data) return;

            const tempColor = new THREE.Color();
            const count = mesh.count;
            const limit = Math.min(count, data.length);

            for (let i = 0; i < limit; i++) {
                const val = data[i];
                // Non-linear scaling for better visibility
                // cnn-explainer uses various colormaps, we'll use a simple threshold + gradient
                const intensity = Math.min(1.0, Math.max(0, val));

                if (intensity > 0.1) {
                    tempColor.copy(CONFIG.baseColor).lerp(CONFIG.activeColor, intensity);
                    mesh.setColorAt(i, tempColor);
                } else {
                    mesh.setColorAt(i, CONFIG.baseColor);
                }
            }
            if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        };

        if (inputPixels) updateMeshColors('input', inputPixels);
        updateMeshColors('conv1', activations.conv1);
        updateMeshColors('pool1', activations.pool1);
        updateMeshColors('conv2', activations.conv2);
        updateMeshColors('pool2', activations.pool2);
        updateMeshColors('flatten', activations.flatten);
        updateMeshColors('dense', activations.dense);
        updateMeshColors('output', activations.output);

    }, [activations, inputPixels]);

    return (
        <div
            ref={containerRef}
            className="w-full h-[600px] relative bg-slate-950/50 rounded-lg overflow-hidden border border-slate-800 backdrop-blur-sm"
        >
            <div className="absolute top-4 left-4 text-slate-400 text-xs font-mono z-10 pointer-events-none select-none">
                <h3 className="text-white font-bold mb-1">Architecture Visualization</h3>
                <p>Input &rarr; Conv1(16) &rarr; Pool1 &rarr; Conv2(32) &rarr; Pool2 &rarr; Dense &rarr; Output</p>
                <p className="mt-2 text-slate-500">Pan: Right Click | Rotate: Left Click | Zoom: Scroll</p>
            </div>
            {!activations && (
                <div className="absolute inset-0 flex items-center justify-center text-slate-500 pointer-events-none">
                    <p>Waiting for inference...</p>
                </div>
            )}
        </div>
    );
}
