import { useMemo, useState } from 'react';
import { ArrowRight, Building2, GraduationCap, Map, Search, X } from 'lucide-react';
import type { CampusDataset, FacultyProfile } from '../../types/campus';
import { campusService } from '../../services/campusService';

const avatarTone: Record<string, string> = { 'dept-aiml': 'faculty-tone-aiml', 'dept-cse': 'faculty-tone-cse', 'dept-ece': 'faculty-tone-ece', 'dept-aids': 'faculty-tone-aids' };
const initials = (name: string) => name.replace(/^(Dr\.|Prof\.)\s*/, '').split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();

export function FacultyFinder({ data, onNavigateOffice }: { data: CampusDataset; onNavigateOffice: (locationId: string) => void }) {
  const [query, setQuery] = useState('');
  const [selectedProfile, setSelectedProfile] = useState<FacultyProfile | null>(null);
  const profiles = useMemo(() => campusService.searchFaculty(query, data), [data, query]);

  return <div className="faculty-finder-page">
    <div className="faculty-demo-banner" role="note"><span>DEMO DATA — NOT ACTUAL CMRIT FACULTY</span><small>All profiles and subject descriptions below are fictional demonstration content.</small></div>
    <label className="faculty-search-panel"><span><Search size={17}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search name, department, designation or subject…"/></span></label>
    {profiles.length ? <div className="faculty-results">{profiles.map(person => <FacultyCard key={person.id} person={person} data={data} onView={() => setSelectedProfile(person)} onNavigateOffice={onNavigateOffice}/>)}</div> : <div className="empty-state faculty-no-results"><GraduationCap size={25}/><h3>No demo profile matched that search</h3><p>Try a faculty name or department such as AIML, CSE, ECE, or AIDS.</p></div>}
    {selectedProfile && <FacultyProfileDialog person={selectedProfile} data={data} onClose={() => setSelectedProfile(null)} onNavigateOffice={onNavigateOffice}/>}
  </div>;
}

function FacultyCard({ person, data, onView, onNavigateOffice }: { person: FacultyProfile; data: CampusDataset; onView: () => void; onNavigateOffice: (locationId: string) => void }) {
  const department = data.departments?.find(item => item.id === person.departmentId);
  const office = data.locations.find(item => item.id === person.officeLocationId);
  const block = data.campusBlocks?.find(item => item.id === person.buildingId);
  const building = block?.name ?? data.buildings.find(item => item.id === person.buildingId)?.name ?? 'Building pending survey';
  const floor = block?.floors.find(item => item.id === person.floorId)?.label ?? data.floors.find(item => item.id === person.floorId)?.name ?? 'Floor pending survey';
  return <article className="faculty-card">
    <div className={`faculty-card-avatar ${avatarTone[person.departmentId ?? ''] ?? ''}`} aria-hidden="true"><span>{initials(person.name)}</span><i><GraduationCap size={15}/></i></div>
    <div className="faculty-card-content">
      <div className="faculty-card-topline"><span className="faculty-department-chip">{department?.name ?? 'Department pending'}</span><span className="demo-identity-tag">FICTIONAL DEMO</span></div>
      <h2>{person.name}</h2><p className="faculty-designation">{person.designation}</p>
      <p className="faculty-specialization">{person.specialization}</p>
      <div className="faculty-office"><Building2 size={15}/><span><b>{building}</b><small>{floor} · {person.officeLabel ?? 'Office placeholder'}</small></span></div>
      <p className="faculty-placeholder-note">{person.officeDetails}</p>
    </div>
    <div className="faculty-card-actions"><button className="secondary-action" onClick={onView}>View profile <ArrowRight size={14}/></button><button className="faculty-disabled-action" disabled={!office} title={office ? undefined : 'Office point and route connections have not been verified'} onClick={() => office && onNavigateOffice(office.id)}><Map size={15}/> Navigate to office</button><small>{office ? 'Graph-connected location' : 'Office navigation unavailable · survey pending'}</small></div>
  </article>;
}

function FacultyProfileDialog({ person, data, onClose, onNavigateOffice }: { person: FacultyProfile; data: CampusDataset; onClose: () => void; onNavigateOffice: (locationId: string) => void }) {
  const department = data.departments?.find(item => item.id === person.departmentId);
  const block = data.campusBlocks?.find(item => item.id === person.buildingId);
  const building = block?.name ?? data.buildings.find(item => item.id === person.buildingId)?.name ?? 'Building pending survey';
  const floor = block?.floors.find(item => item.id === person.floorId)?.label ?? data.floors.find(item => item.id === person.floorId)?.name ?? 'Floor pending survey';
  const office = data.locations.find(item => item.id === person.officeLocationId);
  return <div className="profile-dialog-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="faculty-profile-title">
      <button className="profile-dialog-close" onClick={onClose} aria-label="Close faculty profile"><X size={18}/></button>
      <div className={`faculty-card-avatar dialog-avatar ${avatarTone[person.departmentId ?? ''] ?? ''}`} aria-hidden="true"><span>{initials(person.name)}</span><i><GraduationCap size={15}/></i></div>
      <span className="faculty-demo-banner compact">DEMO DATA — NOT ACTUAL CMRIT FACULTY</span>
      <span className="faculty-department-chip">{department?.name ?? 'Department pending'}</span>
      <h2 id="faculty-profile-title">{person.name}</h2><p className="faculty-designation">{person.designation}</p>
      <dl className="faculty-profile-details"><dt>Illustrative specialization</dt><dd>{person.specialization}</dd><dt>Building context</dt><dd>{building}</dd><dt>Floor context</dt><dd>{floor}</dd><dt>Staff room / office</dt><dd>{person.officeLabel ?? 'Office placeholder'} — exact room not surveyed</dd><dt>Profile details</dt><dd>{person.profileDetails}</dd></dl>
      <p className="faculty-placeholder-note">{person.officeDetails}</p>
      <button className="faculty-disabled-action" disabled={!office} title={office ? undefined : 'Office point and route connections have not been verified'} onClick={() => office && onNavigateOffice(office.id)}><Map size={15}/> Navigate to office</button>
    </section>
  </div>;
}
