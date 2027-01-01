import './fonts';
import {MOTION} from './model';
import {styleOf} from './storefront/sections';
import {Storefront} from './storefront/storefront';
import {newSection, TEMPLATES} from './templates';

/** Development only: draws one block on its own for the library pictures. ?block=hero/dive */
const [type, variant] = (new URLSearchParams(location.search).get('block') ?? 'hero/poster').split('/');
const family = styleOf(type, variant)!.family.toLowerCase();
const from = (TEMPLATES.find(t => t.id === (family === 'marlow' ? 'remix' : family)) ?? TEMPLATES.find(t => t.make().sections.some(s => s.type === type && s.variant === variant)) ?? TEMPLATES[0]).make();
const section = from.sections.find(s => s.type === type && s.variant === variant) ?? newSection(type, variant);
/** See-through menus are only visible on top of something. */
const clear = ['overlay', 'glass', 'night', 'brush', 'care', 'diner'].includes(variant) && type === 'header';
new Storefront(document.getElementById('store')!, {...from, motion: {...MOTION, level: 'off'}, sections: clear ? [section, ...from.sections.filter(x => x.type === 'hero')] : [section]});
