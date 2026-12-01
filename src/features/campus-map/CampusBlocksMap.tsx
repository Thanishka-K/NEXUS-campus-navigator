import type { CampusBlock, CampusDataset } from '../../types/campus';
import { blockIllustrativeTrees } from './illustrativeGreenery';
import './campus-blocks-map.css';

type Props = { data: CampusDataset; selectedBlockId: string | null; onSelect: (id: string) => void };
const points = (block: CampusBlock) => block.mapFootprint.map(point => `${point.x},${point.y}`).join(' ');

export function CampusBlocksMap({ data, selectedBlockId, onSelect }: Props) {
  const blocks = data.campusBlocks ?? [];
  return <div className="blocks-map-wrap">
    <svg className="blocks-map" viewBox={`0 0 ${data.map.width} ${data.map.height}`} role="group" aria-label="Illustrative four-block campus overview">
      <defs><pattern id="block-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#d6e1e3" strokeWidth="1"/></pattern></defs>
      <rect width={data.map.width} height={data.map.height} fill="#f3f7f6"/><rect width={data.map.width} height={data.map.height} fill="url(#block-grid)"/>
      <g className="blocks-illustrative-greenery" aria-hidden="true">{blockIllustrativeTrees.map((tree, index) => <g key={`block-tree-${index}`} className={`block-tree tone-${tree.tone}`} transform={`translate(${tree.x} ${tree.y}) scale(${tree.size})`}>
        <ellipse className="block-tree-shadow" cx="1" cy="5" rx="14" ry="7"/><circle className="block-tree-back" cx="-5" cy="-2" r="9"/><circle className="block-tree-crown" cx="3" cy="-4" r="10"/><circle className="block-tree-front" cx="0" cy="1" r="8"/><circle className="block-tree-highlight" cx="2" cy="-6" r="2.5"/>
      </g>)}</g>
      <text x="48" y="54" className="blocks-map-kicker">CMRIT · BLOCKS A–D</text>
      <text x="48" y="78" className="blocks-map-subtitle">Select a block to review the current campus information.</text>
      {blocks.map(block => <g key={block.id} className={`campus-block-shape ${selectedBlockId === block.id ? 'selected' : ''}`} role="button" tabIndex={0} aria-label={`Explore ${block.name}`} onClick={() => onSelect(block.id)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(block.id); } }}>
        <polygon points={points(block)} className="campus-block-shadow"/><polygon points={points(block)} className="campus-block-body"/>
        <text x={block.labelPosition.x} y={block.labelPosition.y - 5} className="campus-block-code">{block.code}</text>
        <text x={block.labelPosition.x} y={block.labelPosition.y + 20} className="campus-block-name">{block.name}</text>
        <text x={block.labelPosition.x} y={block.labelPosition.y + 43} className="campus-block-use">{block.departments.length ? block.departments.join(' · ') : 'CLASSROOMS · DETAILS PENDING'}</text>
        <title>{block.description}</title>
      </g>)}
      <text x="48" y={data.map.height - 32} className="blocks-map-warning">SCHEMATIC OVERVIEW · PLACEMENT AND PATHWAYS AWAIT CAMPUS SURVEY</text>
    </svg>
  </div>;
}
