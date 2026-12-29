// Finding, naming and re-finding a part inside the prototype's own document.
const PARTS =
	'nav,header,footer,main,aside,section,article,form,table,dialog,figure,button,a,input,select,textarea,h1,h2,h3,h4,ul,ol,li,img,canvas,[role]';
const TAGS = {
	BODY: 'page', NAV: 'nav', HEADER: 'header', FOOTER: 'footer', MAIN: 'main', ASIDE: 'sidebar', SECTION: 'section',
	ARTICLE: 'card', BUTTON: 'button', A: 'link', H1: 'heading', H2: 'heading', H3: 'heading', H4: 'heading', IMG: 'image',
	CANVAS: 'image', FIGURE: 'image', INPUT: 'field', SELECT: 'field', TEXTAREA: 'field', FORM: 'form', TABLE: 'table',
	UL: 'list', OL: 'list', LI: 'list item', DIALOG: 'dialog'
};
const ROLES = { navigation: 'nav', banner: 'header', button: 'button', link: 'link', dialog: 'dialog', tablist: 'nav', list: 'list', img: 'image' };
// Classes that say what state a part is in, so they change while it stays the same part.
const STATE = /^(on|off|active|open|closed|selected|current|done|show|hidden|is-.*|has-.*)$/;

/** A block with words of its own, such as a paragraph. The words on a button or link belong to it. */
function isText(el) {
	return (
		[...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) &&
		!el.closest('a,button,[role=button],[role=link],[role=tab]') &&
		el.ownerDocument.defaultView.getComputedStyle(el).display !== 'inline'
	);
}

export const kindOf = (el) =>
	ROLES[el.getAttribute('role')] ?? TAGS[el.tagName] ?? (isText(el) ? 'text' : 'box');

export function labelOf(el) {
	if (el.tagName === 'BODY') return '';
	const named = el.getAttribute('aria-label') || el.getAttribute('alt') || el.getAttribute('placeholder');
	const text = named || el.querySelector('h1,h2,h3')?.innerText || el.innerText || el.textContent || '';
	const clean = text.replace(/\s+/g, ' ').trim();
	return clean.length > 60 ? `${clean.slice(0, 59)}…` : clean;
}

function looksLikeBox(el) {
	const s = el.ownerDocument.defaultView.getComputedStyle(el);
	return (
		s.display !== 'inline' &&
		(!/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor) ||
			s.backgroundImage !== 'none' ||
			s.boxShadow !== 'none' ||
			parseFloat(s.borderTopWidth) > 0)
	);
}

/** From the clicked element out to the body, without wrappers the same size as what they hold. */
export function chainOf(target) {
	const body = target.ownerDocument.body;
	const chain = [];
	let el = target.closest('svg') ?? target;
	for (; el && el !== body && el !== el.ownerDocument.documentElement; el = el.parentElement) {
		const box = el.getBoundingClientRect();
		const last = chain.at(-1);
		const inner = last?.getBoundingClientRect();
		const same = inner && Math.abs(inner.width - box.width) < 2 && Math.abs(inner.height - box.height) < 2;
		if (!same) chain.push(el);
		else if (el.matches(PARTS) && !last.matches(PARTS)) chain[chain.length - 1] = el;
	}
	return [...chain, body];
}

/** What a click most likely means: the closest element that is a real part, a line of text, or drawn as a box. */
export const partIn = (chain) =>
	chain.find((el) => el.matches(PARTS) || isText(el) || looksLikeBox(el)) ?? chain[0];

function step(el) {
	const css = el.ownerDocument.defaultView.CSS;
	const classes = [...el.classList].filter((c) => !STATE.test(c)).slice(0, 3);
	const name = el.localName + classes.map((c) => `.${css.escape(c)}`).join('');
	const twins = [...el.parentElement.children].filter((x) => x.matches(name));
	if (twins.length < 2) return name;
	const sameTag = [...el.parentElement.children].filter((x) => x.localName === el.localName);
	return `${name}:nth-of-type(${sameTag.indexOf(el) + 1})`;
}

/** The shortest path that finds only this element. */
export function selectorOf(el) {
	const doc = el.ownerDocument;
	if (el === doc.body) return 'body';
	let path = '';
	for (let at = el; at && at !== doc.documentElement; at = at.parentElement) {
		const name = at.id ? `#${doc.defaultView.CSS.escape(at.id)}` : at === doc.body ? 'body' : step(at);
		path = path ? `${name} > ${path}` : name;
		if (doc.querySelectorAll(path).length === 1) return path;
	}
	return path;
}

// ---------- A box drawn over any area ----------
/** What a box is measured against: all of a part's content, so the box stays with it when it scrolls. */
function contentOf(el) {
	const { left, top, width, height } = el.getBoundingClientRect();
	if (el === el.ownerDocument.body || !el.scrollWidth) return { left, top, width, height };
	return {
		left: left - el.scrollLeft,
		top: top - el.scrollTop,
		width: Math.max(width, el.scrollWidth),
		height: Math.max(height, el.scrollHeight)
	};
}
const percent = (part, whole) => Math.round((part / (whole || 1)) * 1000) / 10;

/** A box on the screen as percentages of a part, and back. */
export function areaOf(el, box) {
	const all = contentOf(el);
	return {
		x: percent(box.left - all.left, all.width),
		y: percent(box.top - all.top, all.height),
		width: percent(box.width, all.width),
		height: percent(box.height, all.height)
	};
}
export function boxOf(el, area) {
	const all = contentOf(el);
	if (!area) return el.getBoundingClientRect();
	return {
		left: all.left + (area.x / 100) * all.width,
		top: all.top + (area.y / 100) * all.height,
		width: (area.width / 100) * all.width,
		height: (area.height / 100) * all.height
	};
}

/** The smallest part that the whole box fits in. */
export function holderOf(doc, box) {
	let el = doc.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
	el = el?.closest('svg') ?? el;
	for (; el && el !== doc.body && el !== doc.documentElement; el = el.parentElement) {
		const r = el.getBoundingClientRect();
		const fits = r.left <= box.left + 1 && r.top <= box.top + 1 && r.right >= box.left + box.width - 1 && r.bottom >= box.top + box.height - 1;
		if (fits) return el;
	}
	return doc.body;
}

/** The parts that are mostly inside the box, without the smaller parts they hold. */
export function partsIn(el, box) {
	const found = [];
	for (const part of el.querySelectorAll('*')) {
		if (found.length === 8) break;
		if (found.some((outer) => outer.contains(part)) || !(part.matches(PARTS) || isText(part))) continue;
		const r = part.getBoundingClientRect();
		const width = Math.min(r.right, box.left + box.width) - Math.max(r.left, box.left);
		const height = Math.min(r.bottom, box.top + box.height) - Math.max(r.top, box.top);
		if (width > 0 && height > 0 && width * height > 0.6 * r.width * r.height && part.checkVisibility?.() !== false) found.push(part);
	}
	return found;
}

export function find(doc, selector) {
	try {
		return doc.querySelector(selector);
	} catch {
		return null; // a selector saved from a page that has changed since
	}
}

/** Shared by every page of a prototype: outside <main>, such as its menu or top bar. */
export const isShared = (el) =>
	!el.closest('main') && !el.querySelector('main') && el.tagName !== 'BODY' && !!el.closest('nav,header,footer,aside');
