import { useMemo, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import type { FloorPlan } from '../../types/campus';

export function FloorPlanMap({ plan, onSelectRoom }: { plan: FloorPlan; onSelectRoom: (roomId: string) => void }) {
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; pointerX: number; pointerY: number; x: number; y: number } | null>(null);
  const categories = useMemo(() => ['All', ...new Set(plan.rooms.map(room => room.category))], [plan]);
  const filteredRooms = useMemo(() => plan.rooms.filter(room => (category === 'All' || room.category === category) && (!query.trim() || `${room.name} ${room.category} ${room.details ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()))), [plan, category, query]);
  const visibleIds = new Set(filteredRooms.map(room => room.id));
  const selectedRoom = plan.rooms.find(room => room.id === selectedRoomId);
  const zoom = (factor: number) => setView(current => ({ ...current, scale: Math.max(.8, Math.min(3, current.scale * factor)) }));
  const wheel = (event: WheelEvent<HTMLDivElement>) => { event.preventDefault(); zoom(event.deltaY < 0 ? 1.1 : .9); };
  const pointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0 || (event.target as Element).closest('.floor-room')) return;
    drag.current = { id: event.pointerId, pointerX: event.clientX, pointerY: event.clientY, x: view.x, y: view.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const pointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!drag.current || drag.current.id !== event.pointerId || !svgRef.current) return;
    const bounds = svgRef.current.getBoundingClientRect();
    setView(current => ({ ...current, x: drag.current!.x + (event.clientX - drag.current!.pointerX) * plan.width / bounds.width, y: drag.current!.y + (event.clientY - drag.current!.pointerY) * plan.height / bounds.height }));
  };
  const pointerUp = (event: PointerEvent<SVGSVGElement>) => { drag.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); };
  return <div className="floor-plan-experience">
    <div className="floor-plan-tools"><label className="floor-room-search"><span className="sr-only">Search rooms on this floor</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search room number or name"/></label><label className="floor-category-filter"><span className="sr-only">Filter rooms by category</span><select value={category} onChange={event => setCategory(event.target.value)}>{categories.map(item => <option key={item}>{item}</option>)}</select></label><span className="floor-room-count">{filteredRooms.length} of {plan.rooms.length} places</span></div>
    <div className="floor-plan-frame" onWheel={wheel}><svg ref={svgRef} viewBox={`0 0 ${plan.width} ${plan.height}`} role="group" aria-label="Interactive schematic floor layout" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp}>
      <defs><pattern id={`floor-grid-${plan.floorId}`} width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#e7edeb" strokeWidth="1"/></pattern></defs>
      <g transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}>
        <rect width={plan.width} height={plan.height} rx="18" fill="#f5f8f6"/><rect width={plan.width} height={plan.height} rx="18" fill={`url(#floor-grid-${plan.floorId})`}/>
        <rect x="28" y="54" width="946" height="570" rx="18" className="floor-plan-outline"/>
        {plan.corridors.map((item, index) => <g key={item.id} className="floor-corridor-group" aria-hidden="true"><polyline points={item.geometry.map(point => `${point.x},${point.y}`).join(' ')} className="floor-corridor"/><text x={item.geometry[Math.floor(item.geometry.length / 2)]!.x} y={item.geometry[Math.floor(item.geometry.length / 2)]!.y - 12} className="floor-corridor-label">{index === 0 ? 'MAIN CORRIDOR' : index === 1 ? 'WEST CORRIDOR' : 'CROSS CORRIDOR'}</text></g>)}
        {plan.rooms.map(room => {
          const cx = room.shape.reduce((sum, point) => sum + point.x, 0) / room.shape.length, cy = room.shape.reduce((sum, point) => sum + point.y, 0) / room.shape.length;
          const width = Math.max(...room.shape.map(point => point.x)) - Math.min(...room.shape.map(point => point.x));
          const words = room.name.split(/\s+/), lines: string[] = []; let line = '';
          words.forEach(word => { const candidate = line ? `${line} ${word}` : word; if (candidate.length > Math.max(9, Math.floor(width / 8)) && line) { lines.push(line); line = word; } else line = candidate; }); if (line) lines.push(line);
          const shown = lines.slice(0, 3);
          return <g key={room.id} role="button" tabIndex={visibleIds.has(room.id) ? 0 : -1} aria-hidden={!visibleIds.has(room.id)} aria-label={`${room.name}, ${room.category}${room.details ? `: ${room.details}` : ''}`} className={`floor-room category-${room.category.toLowerCase().replaceAll(' ', '-')} ${selectedRoomId === room.id ? 'selected' : ''} ${visibleIds.has(room.id) ? '' : 'filtered-out'}`} onClick={() => { setSelectedRoomId(room.id); onSelectRoom(room.id); }} onKeyDown={event => { if (visibleIds.has(room.id) && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); setSelectedRoomId(room.id); onSelectRoom(room.id); } }}>
            <polygon points={room.shape.map(point => `${point.x},${point.y}`).join(' ')}/><text x={cx} y={cy} style={{ fontSize: `${Math.max(9, Math.min(13, width / 9))}px` }}>{shown.map((part, i) => <tspan key={i} x={cx} dy={i === 0 ? `${-(shown.length - 1) * .58}em` : '1.16em'}>{part}</tspan>)}</text>
          </g>;
        })}
      </g>
    </svg><div className="floor-map-controls" aria-label="Floor map controls"><button aria-label="Zoom in" onClick={() => zoom(1.2)}><Plus size={15}/></button><button aria-label="Zoom out" onClick={() => zoom(.83)}><Minus size={15}/></button><button aria-label="Reset map view" onClick={() => setView({ scale: 1, x: 0, y: 0 })}><RotateCcw size={14}/></button></div><span className="floor-plan-provenance">SCHEMATIC · ROOM SHAPES NOT TO SCALE · {plan.verification}</span></div>
    <div className="floor-plan-key"><span><i className="floor-key-room"/>Room / facility</span><span><i className="floor-key-corridor"/>Corridor (visual guide, not a route)</span><small>Choose a room to see its supplied label and notes.</small></div>
    {selectedRoom && <aside className="floor-room-detail"><span className="section-kicker">SELECTED PLACE · {selectedRoom.category.toUpperCase()}</span><b>{selectedRoom.name}</b><p>{selectedRoom.details ?? 'Room label transcribed from the supplied floor-board photo.'}</p><small>Position and dimensions are schematic. Indoor routing is not enabled for this plan.</small></aside>}
  </div>;
}
