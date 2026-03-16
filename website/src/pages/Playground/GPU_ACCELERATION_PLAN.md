# GPU Acceleration Plan for 3D Force Graph

## Current State

- **Rendering**: Already GPU-accelerated via Three.js/WebGL
- **Force simulation**: CPU-bound via d3-force-3d (the bottleneck for large graphs)

## Acceleration Options (in order of effort)

### 1. Switch to ngraph force engine (trivial)
- One-line change: add `forceEngine="ngraph"` prop to `<ForceGraph3D>`
- `ngraph.forcelayout3d` is significantly faster than d3-force-3d
- Works immediately, no new dependencies needed
- **File:** `ForceGraph3DCanvas.tsx`

### 2. Web Workers for off-thread simulation (moderate)
- Run force layout in a dedicated Worker so it doesn't block the main thread
- Not faster computation, but smoother UX (no frame drops during layout)
- `react-force-graph-3d` already supports `warmupTicks` to front-load simulation

### 3. WebGPU Compute Shaders (major effort)
- Write n-body force calculations as WGSL compute shaders
- 10-100x speedup for large graphs (thousands of nodes)
- Requires WebGPU browser support (Chrome/Edge stable, Firefox behind flag, no Safari yet)
- Would replace the d3-force engine entirely with custom GPU code

### 4. GPGPU via WebGL transform feedback (major effort, wider compat)
- Encode node positions into textures, run force calculations as fragment shaders
- Libraries like `gpu.js` can help
- Works in all WebGL2 browsers but awkward programming model for graph algorithms

## Recommended Path

1. Start with `forceEngine="ngraph"` — immediate win
2. If still slow, add Web Worker off-thread simulation
3. WebGPU compute only if graph sizes demand it (5k+ nodes)
