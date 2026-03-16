import { useEffect, useRef, useCallback, useMemo } from 'react';
import ForceGraph3D from 'react-force-graph-3d';
import { EDGE_STYLES } from './GraphCanvas';
import * as THREE from 'three';

export interface ForceGraph3DCanvasProps {
  data: {
    nodes: Array<{ id: string; label: string; type: string; file: string; [key: string]: any }>;
    edges: Array<{ id: string; source: string; target: string; type: string }>;
  };
  onNodeClick?: (file: string, label: string) => void;
  visibleNodeTypes: Set<string>;
  visibleEdgeTypes: Set<string>;
  customNodeColors?: Record<string, string>;
}

const NODE_COLORS: Record<string, string> = {
  file:       '#3b82f6',
  folder:     '#6366f1',
  class:      '#f59e0b',
  interface:  '#ec4899',
  function:   '#10b981',
  method:     '#14b8a6',
  struct:     '#f97316',
  enum:       '#a78bfa',
  module:     '#22d3ee',
  namespace:  '#7c3aed',
  default:    '#6b7280',
};

const NODE_SIZES: Record<string, number> = {
  folder:     6,
  file:       4,
  class:      5,
  interface:  4.5,
  function:   3,
  method:     2.5,
  struct:     3.5,
  enum:       3.5,
  namespace:  5.5,
  module:     6,
  default:    3,
};

const getColor = (type: string, custom?: Record<string, string>) =>
  (custom && custom[type]) || NODE_COLORS[type] || NODE_COLORS.default;

const getEdgeColor = (type: string) =>
  EDGE_STYLES[type.toLowerCase()]?.color || '#4a4a5a';

export function ForceGraph3DCanvas({
  data,
  onNodeClick,
  visibleNodeTypes,
  visibleEdgeTypes,
  customNodeColors,
}: ForceGraph3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fgRef = useRef<any>(null);

  // Filter data based on visible types
  const filteredData = useMemo(() => {
    const visibleNodeIds = new Set<string>();
    const nodes = data.nodes
      .filter(n => visibleNodeTypes.has(n.type))
      .map(n => {
        visibleNodeIds.add(n.id);
        return { ...n, color: getColor(n.type, customNodeColors), val: NODE_SIZES[n.type] || NODE_SIZES.default };
      });

    const links = data.edges
      .filter(e => visibleEdgeTypes.has(e.type) && visibleNodeIds.has(e.source) && visibleNodeIds.has(e.target))
      .map(e => ({ ...e, source: e.source, target: e.target, color: getEdgeColor(e.type) }));

    return { nodes, links };
  }, [data, visibleNodeTypes, visibleEdgeTypes, customNodeColors]);

  // Handle resize
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !fgRef.current) return;

    const ro = new ResizeObserver(() => {
      const { width, height } = container.getBoundingClientRect();
      fgRef.current?.width(width);
      fgRef.current?.height(height);
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  const handleNodeClick = useCallback((node: any) => {
    if (onNodeClick && node.file) {
      onNodeClick(node.file, node.label);
    }
  }, [onNodeClick]);

  const nodeThreeObject = useCallback((node: any) => {
    const size = node.val || 3;
    const geometry = new THREE.SphereGeometry(size, 16, 12);
    const material = new THREE.MeshLambertMaterial({
      color: node.color || '#6b7280',
      transparent: true,
      opacity: 0.9,
    });
    const mesh = new THREE.Mesh(geometry, material);

    // Add label sprite
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const fontSize = 48;
    canvas.width = 512;
    canvas.height = 64;
    ctx.font = `${fontSize}px sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = node.label.length > 24 ? node.label.slice(0, 22) + '...' : node.label;
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    const spriteMaterial = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(spriteMaterial);
    sprite.scale.set(size * 6, size * 0.8, 1);
    sprite.position.y = size + 2;

    const group = new THREE.Group();
    group.add(mesh);
    group.add(sprite);
    return group;
  }, []);

  return (
    <div ref={containerRef} className="w-full h-full" style={{ background: '#0a0a14' }}>
      <ForceGraph3D
        ref={fgRef}
        graphData={filteredData}
        nodeThreeObject={nodeThreeObject}
        nodeThreeObjectExtend={false}
        onNodeClick={handleNodeClick}
        linkColor={(link: any) => link.color || '#4a4a5a'}
        linkOpacity={0.4}
        linkWidth={0.5}
        backgroundColor="#0a0a14"
        showNavInfo={false}
        enableNodeDrag={true}
        enableNavigationControls={true}
        warmupTicks={100}
        cooldownTicks={200}
        d3AlphaDecay={0.02}
        d3VelocityDecay={0.3}
      />
    </div>
  );
}
