import { useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { LocateFixed, Minus, Plus, RotateCcw } from 'lucide-react';
import type { CampusBlock } from '../../types/campus';
import { campusSatelliteReference, nearestSatelliteBlock } from '../../data/campusSatellite';
import './campus-satellite-map.css';

type Props = {
  blocks: CampusBlock[];
  selectedBlockId: string | null;
  onSelectBlock: (id: string) => void;
  onOpenBlock: (id: string) => void;
};
type View = { scale: number; x: number; y: number };

export function CampusSatelliteMap({ blocks, selectedBlockId, onSelectBlock, onOpenBlock }: Props) {
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ pointerId: number; x: number; y: number; originX: number; originY: number } | null>(null);
  const dragged = useRef(false);
  const blockById = new Map(blocks.map(block => [block.id, block]));
  const centerOn = (anchor: { x: number; y: number }, scale = 1.8) => setView({
    scale,
    x: campusSatelliteReference.width / 2 - anchor.x * scale,
    y: campusSatelliteReference.height / 2 - anchor.y * scale,
  });
  const selectAnchor = (id: string, x: number, y: number) => { onSelectBlock(id); centerOn({ x, y }); };
  const zoom = (factor: number, clientX?: number, clientY?: number) => {
    const scale = Math.max(.82, Math.min(2.8, view.scale * factor));
    if (clientX === undefined || clientY === undefined || !svgRef.current) {
      setView(current => ({ ...current, scale }));
      return;
    }
    const rect = svgRef.current.getBoundingClientRect();
    const px = (clientX - rect.left) * campusSatelliteReference.width / rect.width;
    const py = (clientY - rect.top) * campusSatelliteReference.height / rect.height;
    setView(current => ({ scale, x: px - (px - current.x) * scale / current.scale, y: py - (py - current.y) * scale / current.scale }));
  };
  const pointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0 || (event.target as Element).closest('[data-map-feature]')) return;
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, originX: view.x, originY: view.y };
    dragged.current = false;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.dataset.unitsX = String(campusSatelliteReference.width / rect.width);
    event.currentTarget.dataset.unitsY = String(campusSatelliteReference.height / rect.height);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const pointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
    if (Math.hypot(event.clientX - drag.current.x, event.clientY - drag.current.y) > 5) dragged.current = true;
    setView(current => ({ ...current, x: drag.current!.originX + (event.clientX - drag.current!.x) * Number(event.currentTarget.dataset.unitsX), y: drag.current!.originY + (event.clientY - drag.current!.y) * Number(event.currentTarget.dataset.unitsY) }));
  };
  const pointerEnd = (event: PointerEvent<SVGSVGElement>) => { drag.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); };
  const selectFromImage = (event: MouseEvent<SVGSVGElement>) => {
    if (dragged.current || (event.target as Element).closest('[data-map-feature]') || !svgRef.current) return;
    const matrix = svgRef.current.getScreenCTM();
    if (!matrix) return;
    const point = svgRef.current.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(matrix.inverse());
    const anchor = nearestSatelliteBlock(
      { x: (local.x - view.x) / view.scale, y: (local.y - view.y) / view.scale },
      150 / view.scale,
    );
    if (anchor) selectAnchor(anchor.blockId, anchor.x * campusSatelliteReference.width, anchor.y * campusSatelliteReference.height);
  };
  return <div className="campus-satellite-card">
    <div className="campus-satellite-topline"><span><i/>Satellite reference · demonstration anchors</span><b>BLOCKS A–D</b></div>
    <div className="campus-satellite-stage" onWheel={event => { event.preventDefault(); zoom(event.deltaY < 0 ? 1.12 : .89, event.clientX, event.clientY); }}>
      <svg ref={svgRef} className="campus-satellite-svg" viewBox={`0 0 ${campusSatelliteReference.width} ${campusSatelliteReference.height}`} role="group" aria-label="Satellite campus image with approximate block selection markers" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onClick={selectFromImage}>
        <g transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}>
          <image href={campusSatelliteReference.image} x="0" y="0" width={campusSatelliteReference.width} height={campusSatelliteReference.height} preserveAspectRatio="none"/>
          {campusSatelliteReference.blocks.map(anchor => {
            const block = blockById.get(anchor.blockId);
            if (!block) return null;
            const x = anchor.x * campusSatelliteReference.width, y = anchor.y * campusSatelliteReference.height;
            const selected = block.id === selectedBlockId;
            return <g key={block.id} className={`satellite-block-pin ${selected ? 'selected' : ''}`} data-map-feature="block" role="button" tabIndex={0} aria-label={`Select ${block.name}; visual position approximate`} onPointerDown={event => event.stopPropagation()} onClick={() => selectAnchor(block.id, x, y)} onDoubleClick={() => onOpenBlock(block.id)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectAnchor(block.id, x, y); } }}>
              <circle className="satellite-pin-halo" cx={x} cy={y} r="25"/>
              <circle className="satellite-pin-dot" cx={x} cy={y} r="17"/>
              <text className="satellite-pin-code" x={x} y={y + 6}>{anchor.code}</text>
              <rect className="satellite-pin-label" x={x + 24} y={y - 12} width={block.name.length * 8 + 20} height="25" rx="12"/>
              <text className="satellite-pin-name" x={x + 36} y={y + 5}>{block.name}</text>
              <title>{block.name} · approximate visual reference only; select to inspect reported data</title>
            </g>;
          })}
        </g>
      </svg>
      <div className="satellite-map-controls" aria-label="Satellite map controls">
        <button aria-label="Zoom in" onClick={() => zoom(1.2)}><Plus size={17}/></button>
        <button aria-label="Zoom out" onClick={() => zoom(1 / 1.2)}><Minus size={17}/></button>
        <button aria-label="Focus selected block" disabled={!selectedBlockId} onClick={() => { const anchor = campusSatelliteReference.blocks.find(item => item.blockId === selectedBlockId); if (anchor) centerOn({ x: anchor.x * campusSatelliteReference.width, y: anchor.y * campusSatelliteReference.height }); }}><LocateFixed size={16}/></button>
        <button aria-label="Reset satellite map view" onClick={() => setView({ scale: 1, x: 0, y: 0 })}><RotateCcw size={16}/></button>
      </div>
      <div className="satellite-map-status">{campusSatelliteReference.status}</div>
    </div>
    <div className="campus-satellite-footer"><span>Click a block marker or nearby building area to focus it, then open its available floor records. Positions are approximate.</span><button disabled={!selectedBlockId} onClick={() => selectedBlockId && onOpenBlock(selectedBlockId)}>Explore selected block</button><small>{campusSatelliteReference.attribution}</small></div>
  </div>;
}
