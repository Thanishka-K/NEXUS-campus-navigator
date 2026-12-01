import { useMemo, useState } from 'react';
import { Building2, Layers, Map } from 'lucide-react';
import type { CampusDataset } from '../../types/campus';
import { FloorPlanMap } from './FloorPlanMap';
import './indoor-floorplans.css';

type Props = { data: CampusDataset; selectedBlockId: string; onSelectBlock: (id: string) => void; selectedFloorId: string; onSelectFloor: (id: string) => void };

export function BlockExplorer({ data, selectedBlockId, onSelectBlock, selectedFloorId, onSelectFloor }: Props) {
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);
  const blocks = data.campusBlocks ?? [];
  const block = blocks.find(item => item.id === selectedBlockId) ?? blocks[0];
  const floor = block?.floors.find(item => item.id === selectedFloorId) ?? block?.floors[0];
  const floorPlan = floor ? data.floorPlans?.find(plan => plan.floorId === floor.id) : undefined;
  const hasPlanTabs = block?.floors.some(item => data.floorPlans?.some(plan => plan.floorId === item.id)) ?? false;
  const areas = useMemo(() => block?.knownAreas.filter(area => floor ? area.floorId === floor.id : !area.floorId) ?? [], [block, floor]);
  const blockLevelAreas = block.knownAreas.filter(area => !area.floorId);
  const selectedArea = areas.find(area => area.name === selectedAreaId);
  const selectedRoom = floorPlan?.rooms.find(room => room.id === selectedAreaId);
  if (!block) return <div className="survey-empty">No campus block records are available.</div>;
  return <div className={`block-explorer ${hasPlanTabs ? 'has-floor-layout-tabs' : ''}`}>
    <aside className="block-explorer-controls">
      <label>Campus block<select value={block.id} onChange={event => { onSelectBlock(event.target.value); setSelectedAreaId(null); }}>{blocks.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <div className="block-status"><Building2 size={17}/><span><b>{block.name}</b><small>{block.floorCount == null ? 'Floor count pending survey' : `${block.floorCount} reported floors`} · {block.verification}</small></span></div>
      {block.departments.length > 0 && <div className="department-tags">{block.departments.map(name => <span key={name}>{name}</span>)}</div>}
      {block.floors.length > 0 && !hasPlanTabs ? <label>Floor<select value={floor?.id} onChange={event => { onSelectFloor(event.target.value); setSelectedAreaId(null); }}>{block.floors.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label> : null}
      {block.floors.length === 0 && <div className="floor-pending"><Layers size={17}/><span>No floor labels have been supplied for {block.name} yet.</span></div>}
      <p className="block-description">{block.description}</p>
      <small className="data-source">Source: {block.source}</small>
    </aside>
    <section className="block-floor-view">
        {floor ? <>
        <header className="floor-view-header"><div><span className="section-kicker">{block.name.toUpperCase()} · FLOOR VIEW</span><h2>{floor.label}</h2></div><span className="verified-badge">{floor.verification}</span></header>
        {block.floors.length > 1 && <div className="indoor-floor-tabs" role="tablist" aria-label={`${block.name} floor plans`}>
          {block.floors.map((item, index) => <button key={item.id} role="tab" title={item.label} aria-selected={item.id === floor.id} className={item.id === floor.id ? 'active' : ''} onClick={() => { onSelectFloor(item.id); setSelectedAreaId(null); }}>
            <b>{item.level ? `${item.level}${item.level === 1 ? 'st' : item.level === 2 ? 'nd' : item.level === 3 ? 'rd' : 'th'}` : `Floor ${index + 1}`}</b><small>{item.label.replace(/^\d+(st|nd|rd|th)\s+Floor\s*[-·]\s*/i, '')}</small>
          </button>)}
        </div>}
        {floorPlan ? <FloorPlanMap key={floor.id} plan={floorPlan} onSelectRoom={id => setSelectedAreaId(id)}/> : <div className="floor-plan-pending"><div className="pending-symbol"><Map size={24}/></div><h3>Floor plan pending survey</h3><p>Room boundaries, corridor positions, entrances and facility coordinates have not been verified. This view will show the surveyed floor plan when its record is added.</p><span>NO ROOM LOCATIONS OR ROUTES ARE DRAWN</span></div>}
        {floor.knownUses.length > 0 && <div className="floor-known-uses"><b>Reported uses</b><span>{floor.knownUses.join(' · ')}</span></div>}
        {areas.length > 0 && <div className="known-area-list"><h3>Known places · positions pending</h3>{areas.map(area => <button key={area.name} className={`known-area-row ${selectedAreaId === area.name ? 'selected' : ''}`} onClick={() => setSelectedAreaId(area.name)}><span className="known-area-icon"><Map size={14}/></span><span><b>{area.name}</b><small>{area.details}</small></span><span className="verified-badge">{area.verification}</span></button>)}</div>}
        {blockLevelAreas.length > 0 && <div className="known-area-list"><h3>Block-level records · floor pending</h3>{blockLevelAreas.map(area => <button key={area.name} className={`known-area-row ${selectedAreaId === area.name ? 'selected' : ''}`} onClick={() => setSelectedAreaId(area.name)}><span className="known-area-icon"><Map size={14}/></span><span><b>{area.name}</b><small>{area.details}</small></span><span className="verified-badge">{area.verification}</span></button>)}</div>}
        {selectedArea && <div className="selected-known-area"><b>{selectedArea.name}</b><p>{selectedArea.details}</p><small>Exact map point and route unavailable until surveyed.</small></div>}
        {selectedRoom && <div className="selected-known-area"><b>{selectedRoom.name}</b><p>{selectedRoom.details ?? selectedRoom.category}{selectedRoom.departmentId ? ` · ${data.departments?.find(item => item.id === selectedRoom.departmentId)?.name ?? ''}` : ''}</p><small>{selectedRoom.verification} · Location and dimensions are illustrative; routing is not enabled for this floor plan.</small></div>}
      </> : <div className="floor-plan-pending no-floor-record"><div className="pending-symbol"><Layers size={24}/></div><h3>Floor details are not available yet</h3><p>Block A and Block D are ready to accept verified floor and room records. No floor count, labels, positions or room layout have been inferred.</p></div>}
    </section>
  </div>;
}
