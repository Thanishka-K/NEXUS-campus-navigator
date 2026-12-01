import { useEffect } from 'react';
import { ArrowRight, Building2, Compass, GraduationCap, Layers, Map, Sparkles, X } from 'lucide-react';
import { pages, type PageName } from '../navigation';

const navIcons = {
  Explore: Compass,
  'Campus map': Map,
  Directory: Building2,
  'Indoor wayfinding': Layers,
  'AI assistant': Sparkles,
  'Facility finder': Sparkles,
  'Faculty finder': GraduationCap,
} satisfies Record<PageName, typeof Compass>;

type SidebarProps = {
  page: PageName;
  theme: 'light' | 'dark';
  onNavigate: (page: PageName) => void;
  onThemeToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
};

export function Sidebar({ page, theme, onNavigate, onThemeToggle, mobileOpen, onMobileClose }: SidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') onMobileClose(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mobileOpen, onMobileClose]);

  const navigate = (destination: PageName) => { onNavigate(destination); onMobileClose(); };

  return <>
    {mobileOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={onMobileClose} />}
    <aside className={`sidebar nexus-sidebar ${mobileOpen ? 'mobile-open' : ''}`} aria-label="Application sidebar">
      <div className="sidebar-header">
        <button className="brand brand-button" onClick={() => navigate('Explore')} aria-label="CMRIT NEXUS home">
          <span className="brand-mark"><Compass size={20}/></span>
          <span className="brand-copy"><b>NEXUS</b><small>CMRIT CAMPUS</small></span>
        </button>
        <button className="sidebar-mobile-close" onClick={onMobileClose} aria-label="Close navigation"><X size={18}/></button>
        <div className="campus-select" aria-label="CMR Institute of Technology, Bengaluru">
          <span className="campus-glyph">C</span>
          <span><b>CMR Institute of Technology</b><small>Bengaluru, Karnataka</small></span>
          <span className="campus-presence" aria-hidden="true" />
        </div>
      </div>

      <div className="sidebar-navigation">
        <div className="nav-caption">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {pages.map(label => {
            const Icon = navIcons[label];
            return <button key={label} onClick={() => navigate(label)} className={`nav-item ${page === label ? 'active' : ''}`} aria-current={page === label ? 'page' : undefined}>
              <Icon className="nav-icon" aria-hidden="true"/>
              <span className="nav-label">{label}</span>
              {label === 'AI assistant' && <span className="nav-new">LOCAL</span>}
            </button>;
          })}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <button className="sidebar-info-link" onClick={() => navigate('Directory')}><span><b>Campus information</b><small>Demonstration data · survey pending</small></span><ArrowRight size={15}/></button>
        <button className="theme-toggle" onClick={onThemeToggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
          <span className="theme-icon">{theme === 'dark' ? <Sparkles size={16}/> : <Compass size={16}/>}</span>
          <span>{theme === 'dark' ? 'Light appearance' : 'Dark appearance'}</span>
          <span className={`theme-switch ${theme === 'dark' ? 'on' : ''}`} aria-hidden="true"><i/></span>
        </button>
        <div className="profile"><div className="avatar">G</div><span><b>Guest explorer</b><small>Local demo</small></span><span className="profile-status" aria-label="Guest profile"/></div>
      </div>
    </aside>
  </>;
}
