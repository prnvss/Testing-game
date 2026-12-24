import {uid, type Design} from '../model';
import {newSection} from '../templates';

/** Where a new block goes when it is clicked, not dropped: menus on top, footers last, the rest above the footer. */
function usualPlace(d: Design, type: string) {
  const foot = d.sections.findIndex(x => x.type === 'footer');
  if (type === 'announcement') return 0;
  if (type === 'header') return d.sections.findLastIndex(x => x.type === 'announcement') + 1;
  return foot < 0 || type === 'footer' ? d.sections.length : foot;
}
export function addBlock(d: Design, type: string, variant: string, id: string, before?: string): Design {
  const sections = [...d.sections];
  const at = before === undefined ? usualPlace(d, type) : before ? sections.findIndex(s => s.id === before) : sections.length;
  sections.splice(at < 0 ? sections.length : at, 0, {...newSection(type, variant), id});
  return {...d, sections};
}
export function moveBlock(d: Design, id: string, before: string): Design {
  const from = d.sections.findIndex(s => s.id === id);
  if (from < 0 || id === before || d.sections[from + 1]?.id === before || (!before && from === d.sections.length - 1)) return d;
  const sections = d.sections.filter(s => s.id !== id);
  const at = before ? sections.findIndex(s => s.id === before) : sections.length;
  sections.splice(at < 0 ? sections.length : at, 0, d.sections[from]);
  return {...d, sections};
}
export const newId = uid;
