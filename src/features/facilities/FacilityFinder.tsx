import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Bookmark, Building2, GraduationCap, Layers, Map, Navigation, Search, Sparkles, Utensils } from 'lucide-react';
import type { CampusDataset } from '../../types/campus';
import { campusService, type FacilityResult } from '../../services/campusService';

const facilityCategories = ['All', 'Administration', 'Academic', 'Laboratory', 'Library', 'Dining', 'Washroom', 'Drinking water', 'Lift', 'Staircase', 'Ramp', 'Lobby', 'Emergency', 'First aid'];
const getIcon = (category: string) => category === 'Library' ? Bookmark : category === 'Dining' ? Utensils : category === 'Department' || category === 'Academic' ? GraduationCap : category === 'Lift' || category === 'Staircase' || category === 'Ramp' ? Layers : category === 'Laboratory' ? Sparkles : category === 'Emergency' || category === 'First aid' ? Navigation : Building2;

export function FacilityFinder({ data, onNavigate, onViewMap }: { data: CampusDataset; onNavigate: (facility: FacilityResult, startId?: string) => void; onViewMap: (facility: FacilityResult) => void }) {
  const [query, setQuery] = useState(''), [category, setCategory] = useState('All'), [blockId, setBlockId] = useState('All'), [floorId, setFloorId] = useState('All'), [startId, setStartId] = useState(''), [showNearest, setShowNearest] = useState(false);
  const results = useMemo(() => campusService.searchFacilities({ query, category, blockId: blockId === 'All' ? undefined : blockId, floorId: floorId === 'All' ? undefined : floorId }), [data, query, category, blockId, floorId]);
  const nearest = startId ? campusService.findNearestFacility(startId, category === 'All' ? 'Dining' : category) : [];
  const floorsForFilter = [
    ...(data.campusBlocks ?? []).filter(block => blockId === 'All' || block.id === blockId).flatMap(block => block.floors.map(floor => ({ id: floor.id, label: `${block.name} · ${floor.label}` }))),
    ...data.floors.map(floor => ({ id: floor.id, label: `${data.buildings.find(building => building.id === floor.buildingId)?.name} · ${floor.name} (demo)` })),
  ].filter((floor, index, all) => all.findIndex(item => item.id === floor.id) === index);

  return <div className="facility-finder-page">
    <div className="facility-demo-banner" role="note"><span>DEMONSTRATION FACILITY DATA</span><small>Unverified records are placeholders. They are not claims about exact campus locations or availability.</small></div>
    <div className="facility-toolbar">
      <label className="facility-search"><span>Search facilities</span><div><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Washroom, library, lift, office…"/></div></label>
      <label>Category<select value={category} onChange={event => setCategory(event.target.value)}>{facilityCategories.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Building<select value={blockId} onChange={event => { setBlockId(event.target.value); setFloorId('All'); }}><option value="All">All buildings</option>{(data.campusBlocks ?? []).map(block => <option key={block.id} value={block.id}>{block.name}</option>)}<option value="__unassigned__">Building pending survey</option></select></label>
      <label>Floor<select value={floorId} onChange={event => setFloorId(event.target.value)}><option value="All">All floors</option>{floorsForFilter.map(floor => <option key={floor.id} value={floor.id}>{floor.label}</option>)}<option value="__unassigned__">Floor pending survey</option></select></label>
    </div>
    <section className="nearest-finder"><div><span className="section-kicker">GRAPH-BASED SEARCH</span><h2>Find nearest</h2><p>Distances follow connected demonstration pathways. Placeholder facilities without graph nodes are excluded.</p></div><label>Starting point<select value={startId} onChange={event => setStartId(event.target.value)}><option value="">Select a starting place</option>{data.locations.map(location => <option key={location.id} value={location.id}>{location.name}</option>)}</select></label><button className="route-button" disabled={!startId} onClick={() => setShowNearest(true)}>Find nearest {category === 'All' ? 'dining location' : category.toLowerCase()} <ArrowRight size={14}/></button>{showNearest && <div className="nearest-results">{nearest.length ? nearest.slice(0, 3).map(item => <div key={item.facility.id}><b>{item.facility.name}</b><span>{item.route.meters} illustrative metres · about {item.route.minutes} min</span><button onClick={() => onNavigate(item.facility, startId)}>Show route <Navigation size={13}/></button></div>) : <p>No graph-connected {category === 'All' ? 'dining' : category.toLowerCase()} locations were found from that starting place.</p>}</div>}</section>
    <div className="facility-results"><div className="results-title"><span>{results.length} MATCHING RECORDS</span><span>Location verification is shown on each record.</span></div>
      {results.map(item => { const Icon = getIcon(item.category); return <article className="facility-result" key={item.id}>
        <div className="detail-icon facility-category-icon"><Icon size={20}/></div>
        <div className="facility-result-copy"><div className="facility-status-line"><span className="section-kicker">{item.category.toUpperCase()} · {item.verification}</span>{item.availability && <span className={`facility-availability ${item.availability.toLowerCase()}`}>{item.availability}</span>}</div><h3>{item.name}</h3><p>{item.description}</p><small className="facility-location-label">{item.locationLabel}</small></div>
        <div className="facility-actions"><button className="secondary-action" onClick={() => onViewMap(item)}><Map size={14}/> View on map</button>{item.routeLocationId ? <button className="route-button" onClick={() => onNavigate(item, startId || undefined)}>Navigate here <ArrowRight size={14}/></button> : <button className="faculty-disabled-action" disabled title="No validated route node or pathway is attached to this placeholder."><Navigation size={14}/> Navigate unavailable</button>}{item.canOpenBlock && !item.routeLocationId && <button className="facility-block-detail" onClick={() => onNavigate(item)}><ArrowUpRight size={13}/> Open block details</button>}{!item.routeLocationId && <small>Exact point and route pending survey</small>}</div>
      </article>; })}
      {!results.length && <div className="empty-state"><Building2 size={25}/><h3>No matching facility records</h3><p>Try another category, building, floor or search term. Missing locations are not inferred from the block descriptions.</p><button className="secondary-action" onClick={() => { setQuery(''); setCategory('All'); setBlockId('All'); setFloorId('All'); }}>Clear filters</button></div>}
    </div>
  </div>;
}
