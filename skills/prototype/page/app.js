import { areaOf, boxOf, chainOf, find, holderOf, isShared, kindOf, labelOf, partIn, partsIn, selectorOf } from './picker.js';
import { LONGEST, qr } from './qr.js';
import { connect } from './sync.js';
import { asMarkdown, keyOf, numberOf, onPage, put, REASONS, remove, VERDICTS } from './ratings.js';
import { kind, lang, reason, setLang, t } from './text.js';

const $ = (id) => document.getElementById(id);
const make = (tag, props = {}, ...kids) => {
	const el = Object.assign(document.createElement(tag), props);
	el.append(...kids);
	return el;
};
const icon = (name) => {
	const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
	const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
	svg.setAttribute('aria-hidden', 'true');
	use.setAttribute('href', `#i-${name}`);
	svg.append(use);
	return svg;
};
const form = $('form');
const SIZES = { desktop: [1440], phone: [390, 844], small: [360, 780] };
// A phone, held either way: the prototype fills the screen. The same condition is in style.css.
const narrow = matchMedia('(max-width: 800px), (pointer: coarse) and (max-height: 500px)');
const sideways = matchMedia('(orientation: landscape)');
const touch = matchMedia('(pointer: coarse)');
/** The real screen that is being looked at. On the computer that is the one of a rating it went back to, if any. */
const screenNow = () => {
	if (!narrow.matches) return store.screen ?? undefined;
	if (!touch.matches) return { width: innerWidth, height: innerHeight }; // a narrow window on a computer
	// iPhones give the same width and height either way round.
	const [short, long] = [screen.width, screen.height].sort((a, b) => a - b);
	return sideways.matches ? { width: long, height: short } : { width: short, height: long };
};
/** On a phone the size is the phone's own, so its ratings show up at that size on the computer. */
const sizeNow = () => {
	if (!narrow.matches) return store.size;
	const { width, height } = screenNow();
	return Math.min(width, height) < 375 ? 'small' : 'phone';
};
/** A size by name, with the real screen if it is known. The marks around it keep the width first in Arabic. */
const sizeText = (size, real) => (real ? `${t(size)} \u{2066}${real.width} × ${real.height}\u{2069}` : t(size));

// ---------- What is remembered ----------
const KEY = 'prototype-review';
// `shown` holds the ids on the board, in order. More than one is a comparison.
// `session` is the run of the server that last had this list, and `float` where the phone's button was left.
// `follow` makes a phone show what the computer shows. `screen` is a phone's real screen, shown instead of the usual `size`.
let store = { follow: true, list: [], session: null, lang: 'ar', size: 'desktop', screen: null, shown: [], float: { left: false, y: 0.8 } };
function load() {
	try {
		const { proto, ...saved } = JSON.parse(localStorage.getItem(KEY)) ?? {};
		if (proto) store.shown = [proto]; // saved before prototypes could be compared
		store = { ...store, ...saved };
	} catch (error) {
		console.warn('Saved ratings could not be read.', error);
	}
}
/** False when the browser refuses, so nobody is told a rating is safe when it is not. */
function save() {
	try {
		localStorage.setItem(KEY, JSON.stringify(store));
		return true;
	} catch (error) {
		console.warn('Ratings are not being saved.', error);
		say(t('noStore'));
		return false;
	}
}
let quiet; // on a phone the message lies over the prototype, so it goes away
function say(text, stays = false) {
	clearTimeout(quiet);
	if ($('status').textContent !== text) $('status').textContent = text;
	if (text && narrow.matches && !stays) quiet = setTimeout(() => say(''), 4000);
}

// ---------- The list, shared with the phone ----------
let remote = false; // this is the phone, not the computer that runs the server
let link = 'ok'; // whether the server answers
let board = null;
function edit(change) {
	store.list = board.change(change);
	showList();
	return save();
}
/** On the phone a rating is safe once the computer has it. */
function saySaved() {
	if (!remote) say(t('saved'));
	else if (link === 'ok') say(t('sent'));
	else say(t(link), true);
}
function join() {
	board = connect({
		list: store.list,
		session: store.session,
		onTake(state) {
			remote = state.remote;
			$('share').hidden = remote;
			$('followbox').hidden = !remote;
			theirs = state.view;
			followed ??= theirs.n; // a phone starts where its link or its last visit put it
			track();
			const same = JSON.stringify(state.list) === JSON.stringify(store.list);
			if (same && store.session === state.session) return;
			store.list = state.list;
			store.session = state.session;
			if (!same) showList();
			save();
		},
		onState(now) {
			const before = link;
			link = now;
			// The computer keeps its own copy, so only the phone has something to lose.
			if (!remote || now === before) return;
			if (now === 'ok') say('');
			else say(t(now), true);
		}
	});
	board.run();
	const tick = () => {
		if (document.hidden) return;
		board.run();
		note();
		track();
	};
	setInterval(tick, 1000);
	document.addEventListener('visibilitychange', tick);
}

// ---------- Where each screen is ----------
const PLACE = 'prototype-review-place';
let noted = ''; // the last place that was written down
let theirs = null; // what the computer shows
let followed = null; // the last move of the computer that this phone has seen
/** Remembers this tab's place for a reload, and lets the phones know where the computer is. */
function note() {
	const [pane] = panes;
	if (!pane?.frame.contentWindow?.location.pathname.startsWith(pane.proto.base)) return; // still loading
	const place = JSON.stringify({ proto: pane.proto.id, route: route(pane) });
	if (place === noted) return;
	noted = place;
	try {
		sessionStorage.setItem(PLACE, place);
	} catch (error) {
		console.warn('A reload will not keep this place.', error);
	}
	if (remote || !board) return;
	fetch('view', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: place }).catch(() => (noted = '')); // try again on the next tick
}
function lastPlace() {
	try {
		return JSON.parse(sessionStorage.getItem(PLACE));
	} catch {
		return null;
	}
}
/** Moves this phone to where the computer went, but never while something is being rated or looked up. */
function track() {
	const { classList } = document.body;
	if (!remote || !store.follow || !panes.length || theirs.n === followed) return;
	if (picked || classList.contains('listing') || classList.contains('boxing')) return;
	followed = theirs.n;
	const proto = byId(theirs.proto);
	if (!proto) return;
	const [now] = panes;
	if (now.proto === proto && route(now) === theirs.route) return;
	if (now.proto !== proto) show([proto.id]);
	open(panes[0], proto, theirs.route);
	say(`${t('moved')} ${proto.title}`);
}

// ---------- The prototypes on the board ----------
let protos = [];
let panes = []; // in the order they are shown
const byId = (id) => protos.find((p) => p.id === id);
const mode = () => document.querySelector('[name=mode]:checked').value;
const doc = (pane) => pane.frame.contentDocument;
const options = () => protos.map((p) => new Option(`${p.id.split('/').at(-1)} (${p.title})`, p.id));
const SMALLEST = 300; // px on this page. Below it a prototype is too small to judge, so the board scrolls.

/** One prototype on the board: its frame, and the outlines over it. */
function makePane() {
	const el = $('pane').content.cloneNode(true).firstElementChild;
	const part = (selector) => el.querySelector(selector);
	const pane = {
		el,
		select: part('select'),
		close: part('button'),
		stage: part('.stage'),
		frame: part('iframe'),
		marks: part('.marks'),
		hover: part('.hover'),
		picked: part('.picked'),
		drawn: part('.drawn'),
		pool: [],
		scale: 1,
		proto: null
	};
	pane.select.append(...options());
	pane.select.onchange = (e) => choose(panes.indexOf(pane), e.target.value);
	pane.close.onclick = () => {
		show(panes.filter((x) => x !== pane).map((x) => x.proto.id));
		$('compare').focus();
	};
	watchBox(pane);
	pane.frame.addEventListener('load', () => {
		hovered = null;
		watch(pane);
		note();
		pane.frame.contentWindow.addEventListener('hashchange', () => {
			note();
			if (picked?.pane === pane) drop();
			follow(pane);
		});
	});
	return pane;
}

function route(pane) {
	const { pathname, hash } = pane.frame.contentWindow.location;
	return pathname.replace(pane.proto.base, '').replace(/^index\.html$/, '') + hash || '/';
}
const here = (pane) => ({ proto: pane.proto.id, route: route(pane), size: sizeNow() });
const hashOf = (pane) => pane.frame.contentWindow?.location.hash ?? '';

function open(pane, proto, at) {
	pane.proto = proto;
	pane.frame.title = proto.title;
	pane.frame.src = proto.base + (at === '/' ? '' : at);
}

/** Prototypes of one set share their page addresses, so the ones beside this pane open the same screen. */
function follow(pane) {
	const hash = hashOf(pane);
	for (const next of panes) {
		if (!hash || next === pane || next.proto.set !== pane.proto.set) continue;
		const { location } = next.frame.contentWindow;
		if (!location.pathname.startsWith(next.proto.base) || location.hash === hash) continue;
		// A bare hash would be read as an address of this page, so give the whole one.
		location.replace(location.href.split('#')[0] + hash);
	}
}

/** Puts these prototypes on the board. A narrow screen has room for the first one only. */
function show(ids) {
	const known = [...new Set(ids)].filter(byId);
	store.shown = known.length ? known : [protos[0].id];
	save();
	const wanted = store.shown.slice(0, narrow.matches ? 1 : undefined).map(byId);
	const from = panes[0] && { set: panes[0].proto.set, hash: hashOf(panes[0]) };
	const spare = panes.filter((pane) => !wanted.includes(pane.proto));
	if (picked && spare.includes(picked.pane)) drop();
	panes = wanted.map((proto) => {
		const kept = panes.find((pane) => pane.proto === proto);
		if (kept) return kept;
		const pane = spare.shift() ?? makePane();
		open(pane, proto, proto.set === from?.set ? from.hash : '');
		return pane;
	});
	for (const pane of spare) pane.el.remove();
	panes.forEach((pane, i) => {
		// Moving a frame in the page would reload it, so only its place in the grid changes.
		pane.el.style.order = i;
		if (!pane.el.isConnected) $('canvas').append(pane.el);
	});
	showControls();
}

/** Changes the prototype in one place. If it is already on the board, the two swap places. */
function choose(place, id) {
	const next = [...store.shown];
	const at = next.indexOf(id);
	if (at >= 0) next[at] = next[place];
	next[place] = id;
	show(next);
}

function fit() {
	const usual = store.screen ? [store.screen.width, store.screen.height] : SIZES[store.size];
	const [width, full] = narrow.matches ? [$('canvas').clientWidth] : usual;
	const css = getComputedStyle($('canvas'));
	const gaps = parseFloat(css.columnGap) * (panes.length - 1);
	const room = ($('canvas').clientWidth - parseFloat(css.paddingLeft) * 2 - gaps) / panes.length;
	const crowded = panes.length > 1 && room < SMALLEST;
	$('canvas').classList.toggle('crowded', crowded);
	for (const pane of panes) {
		const roomX = crowded ? SMALLEST : room;
		const roomY = $('canvas').clientHeight - parseFloat(css.paddingTop) * 2 - pane.stage.offsetTop;
		const scale = Math.min(1, roomX / width, full ? roomY / full : 1);
		const tall = full ?? roomY / scale;
		pane.scale = scale;
		pane.stage.classList.toggle('phone', !!full);
		const { style } = pane.stage;
		style.width = `${width}px`;
		style.height = `${tall}px`;
		style.transform = `scale(${scale})`;
		// The box keeps its full size after scaling, so give the extra room back.
		style.marginRight = `${width * (scale - 1)}px`;
		style.marginBottom = `${tall * (scale - 1)}px`;
		style.setProperty('--scale', scale);
		pane.el.style.width = `${width * scale}px`;
	}
}

// ---------- Picking ----------
let hovered = null; // { el, pane }
let pointed = ''; // the key of the rating whose row is under the pointer or has the focus
// { pane, el, chain, rating, before, key }. `el` is null for a saved part that is not on the page, `before` is
// the rating the part had when it was picked, and `key` is where the list holds it now.
let picked = null;

function watch(pane) {
	const win = pane.frame.contentWindow;
	const rating = () => mode() === 'rate';
	const isEl = (x) => x?.nodeType === 1;
	let start = null; // where a finger went down
	win.addEventListener(
		'pointermove',
		(e) => {
			hovered = rating() && e.pointerType !== 'touch' && isEl(e.target) ? { el: partIn(chainOf(e.target)), pane } : null;
		},
		true
	);
	win.document.documentElement.addEventListener('pointerleave', () => (hovered = null));
	for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick', 'submit']) {
		win.addEventListener(
			type,
			(e) => {
				if (!rating()) return;
				e.preventDefault();
				e.stopImmediatePropagation();
				if (e.button !== 0 || !isEl(e.target)) return;
				// A finger picks when it lifts, and only if it stayed in place, so scrolling picks nothing.
				if (e.pointerType === 'touch') {
					if (type === 'pointerdown') start = { x: e.clientX, y: e.clientY, top: win.scrollY };
					if (type !== 'pointerup' || !start) return;
					const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y) + Math.abs(win.scrollY - start.top);
					start = null;
					if (moved > 10) return;
				} else if (type !== 'pointerdown') return;
				const chain = chainOf(e.target);
				pick(pane, partIn(chain), chain);
			},
			true
		);
	}
	win.addEventListener('keydown', onKey);
}

/** Drawing a box. The outlines' layer takes the pointer meanwhile, so the prototype can't scroll away. */
function watchBox(pane) {
	const { marks, drawn } = pane;
	let from = null;
	const at = (e) => {
		const r = marks.getBoundingClientRect();
		const within = (n, most) => Math.min(Math.max(n, 0), most) / pane.scale;
		return { x: within(e.clientX - r.left, r.width), y: within(e.clientY - r.top, r.height) };
	};
	const boxTo = (to) => ({
		left: Math.min(from.x, to.x),
		top: Math.min(from.y, to.y),
		width: Math.abs(from.x - to.x),
		height: Math.abs(from.y - to.y)
	});
	marks.addEventListener('pointerdown', (e) => {
		if (!e.isPrimary || e.button !== 0) return;
		from = at(e);
		marks.setPointerCapture(e.pointerId);
	});
	marks.addEventListener('pointermove', (e) => from && e.isPrimary && lay(pane, drawn, boxTo(at(e))));
	marks.addEventListener('pointerup', (e) => {
		if (!from || !e.isPrimary) return;
		const box = boxTo(at(e));
		from = null;
		lay(pane, drawn, null);
		if (box.width < 12 || box.height < 12) return say(t('hintBox')); // a tap, not a box
		pickArea(pane, box);
	});
	marks.addEventListener('pointercancel', () => {
		from = null;
		lay(pane, drawn, null);
	});
}

function pickArea(pane, box) {
	const el = holderOf(doc(pane), box);
	const parts = partsIn(el, box).map((x) => ({ kind: kindOf(x), label: labelOf(x), selector: selectorOf(x) }));
	const label = parts.map((p) => p.label).filter(Boolean).join(', ');
	const rating = {
		...describe(pane, el),
		kind: 'area',
		label: label.length > 60 ? `${label.slice(0, 59)}…` : label,
		area: areaOf(el, box),
		parts,
		reasons: [],
		note: '',
		mix: false,
		everywhere: isShared(el)
	};
	picked = { pane, el, chain: [], rating };
	setTool('tap'); // one box at a time, so the page can be scrolled again
	showForm();
}

function describe(pane, el) {
	const root = doc(pane).documentElement;
	return {
		...here(pane),
		screen: screenNow(),
		selector: selectorOf(el),
		kind: kindOf(el),
		label: labelOf(el),
		lang: root.lang,
		theme: root.dataset.theme ?? root.dataset.mode ?? ''
	};
}

/** What is typed in the form now. */
function typed() {
	const data = new FormData(form);
	return {
		verdict: data.get('verdict') ?? undefined,
		reasons: data.getAll('reason'),
		note: data.get('note').trim(),
		mix: data.has('mix')
	};
}

function pick(pane, el, chain = chainOf(el), carry = {}) {
	const found = describe(pane, el);
	const old = onPage(store.list, found).find((r) => !r.area && r.selector === found.selector);
	const blank = { ...found, reasons: [], note: '', mix: false, ...carry, everywhere: isShared(el) };
	picked = { pane, el, chain, rating: old ?? blank, before: old, key: old && keyOf(old) };
	showForm();
	if (!old && carry.verdict) keep();
}

function drop() {
	const had = picked;
	picked = null;
	showForm();
	if (had && narrow.matches) $('review').focus();
}

function showForm() {
	form.hidden = !picked;
	$('idle').hidden = !!picked;
	$('acts').hidden = !picked;
	$('export').hidden = !!picked;
	document.body.classList.toggle('rating', !!picked);
	if (!picked) return;
	const { rating, before } = picked;
	document.body.classList.remove('wide', 'listing');
	panelLabel();
	$('part').textContent = [kind(rating.kind), rating.label].filter(Boolean).join(': ');
	showChain();
	form.reset();
	const f = form.elements;
	f.verdict.value = rating.verdict ?? '';
	f.note.value = rating.note;
	f.mix.checked = rating.mix;
	f.everywhere.checked = rating.everywhere;
	for (const box of form.querySelectorAll('[name=reason]')) box.checked = rating.reasons.includes(box.value);
	$('delete').hidden = !before;
	$('scroll').scrollTop = 0;
	showMore();
	say('');
}

/** The details wait until there is a verdict to explain. */
function showMore() {
	const { verdict } = typed();
	$('more').hidden = !verdict;
	$('done').disabled = !verdict;
}

function showChain() {
	const { pane, el, chain } = picked;
	$('gone').hidden = !!el;
	$('chainbox').hidden = !el || chain.length < 2;
	$('chain').replaceChildren(
		...(el ? chain : []).map((x) => {
			const b = make('button', { type: 'button', textContent: kind(kindOf(x)) });
			b.title = selectorOf(x);
			b.setAttribute('aria-pressed', x === el);
			b.onclick = () => {
				const carry = typed();
				undo();
				pick(pane, x, chain, carry);
				$('chain').children[chain.indexOf(x)].focus();
			};
			b.onpointerenter = () => (hovered = { el: x, pane });
			b.onpointerleave = () => (hovered = null);
			return b;
		})
	);
}

/** Saves what the form holds. It runs on every change, so leaving the form loses nothing. */
function keep() {
	const now = typed();
	if (!now.verdict) return;
	const rating = { ...picked.rating, ...now, everywhere: form.elements.everywhere.checked };
	// Rated again on another phone, or with the phone turned: this is the screen it was seen on.
	if (narrow.matches && rating.size === sizeNow()) rating.screen = screenNow();
	const { key } = picked;
	picked.key = keyOf(rating);
	if (edit((list) => put(list, rating, key))) saySaved();
}
/** Puts the list back to how it was when the part was picked. */
function undo() {
	const { before, key } = picked;
	if (!key) return;
	edit((list) => (before ? put(list, before, key) : remove(list, key)));
}
form.addEventListener('input', () => {
	showMore();
	keep();
});
form.addEventListener('submit', (e) => {
	e.preventDefault();
	drop();
	saySaved();
});
function cancel() {
	undo();
	drop();
}
$('cancel').onclick = cancel;
$('delete').onclick = () => {
	const { key } = picked;
	drop();
	if (edit((list) => remove(list, key))) say(t('removed'));
};
$('whole').onclick = () => pick(panes[0], doc(panes[0]).body);

function onKey(e) {
	if (e.key !== 'Escape' || $('sharebox').open) return;
	if (picked) cancel();
	else if (document.body.classList.contains('listing')) closeList();
	else setTool('tap');
}
addEventListener('keydown', onKey);

// ---------- Outlines over the prototype ----------
const place = (pane, box, el, area) => lay(pane, box, el?.isConnected ? boxOf(el, area) : null);
function lay(pane, box, r) {
	box.hidden = !r || (!r.width && !r.height);
	if (box.hidden) return;
	box.style.transform = `translate(${r.left}px, ${r.top}px)`;
	box.style.width = `${r.width}px`;
	box.style.height = `${r.height}px`;
	// Its number sits beside the corner, but never outside the frame. In pixels of this page.
	box.style.setProperty('--x', `${Math.max(-r.left * pane.scale, -27)}px`);
	box.style.setProperty('--y', `${Math.max(-r.top * pane.scale, -8)}px`);
}
/** The parts around this one that could be picked instead. A drawn box has none. */
const chainFor = (el, rating) => (el && !rating.area ? chainOf(el) : []);
/** Scrolls the picked part, or what a box covers, to the middle. */
function center() {
	const { pane, el, rating } = picked;
	if (!el) return;
	const first = rating.area && rating.parts[0] && find(doc(pane), rating.parts[0].selector);
	if (first || !rating.area) return (first || el).scrollIntoView({ block: 'center' });
	const { top, height } = boxOf(el, rating.area);
	const win = pane.frame.contentWindow;
	win.scrollBy(0, top + height / 2 - win.innerHeight / 2);
}
/** Every frame, because prototypes redraw, scroll and animate without telling this page. */
function outline() {
	requestAnimationFrame(outline);
	for (const pane of panes) if (doc(pane)?.body) outlineIn(pane);
}
function outlineIn(pane) {
	const rating = mode() === 'rate';
	const holds = picked?.pane === pane;
	// A redraw replaces the element; find its new copy.
	if (holds && !picked.el?.isConnected) {
		const before = picked.el;
		picked.el = find(doc(pane), picked.rating.selector);
		picked.chain = chainFor(picked.el, picked.rating);
		if (picked.el !== before) showChain();
	}
	const over = rating && hovered?.pane === pane ? hovered.el : null;
	place(pane, pane.hover, over !== picked?.el ? over : null);
	place(pane, pane.picked, holds ? picked.el : null, picked?.rating.area);
	const mine = rating ? onPage(store.list, here(pane)) : [];
	while (pane.pool.length < mine.length) {
		const box = make('div');
		pane.pool.push(box);
		pane.marks.prepend(box);
	}
	pane.pool.forEach((box, i) => {
		box.className = mine[i]?.verdict ?? '';
		if (mine[i]) {
			box.dataset.n = numberOf(store.list, mine[i]);
			box.classList.toggle('lit', keyOf(mine[i]) === pointed);
		}
		place(pane, box, mine[i] && find(doc(pane), mine[i].selector), mine[i]?.area);
	});
}

// ---------- The list ----------
function showList() {
	const { list } = store;
	$('none').hidden = list.length > 0;
	pointed = '';
	$('count').replaceChildren(
		...(list.length ? VERDICTS : []).map((v) =>
			make(
				'span',
				{ className: v, title: t(v) },
				icon(v),
				make('span', { className: 'sr', textContent: t(v) }),
				` ${list.filter((r) => r.verdict === v).length}`
			)
		)
	);
	$('openlist').lastElementChild.textContent = list.length ? `${t('list')} (${list.length})` : t('list');
	for (const id of ['copy', 'download', 'clear']) $(id).disabled = !list.length;
	$('list').replaceChildren(
		...Object.entries(titles()).flatMap(([id, title]) => {
			const mine = list.filter((r) => r.proto === id);
			return mine.length ? [make('h3', { textContent: title, dir: 'auto' }), ...mine.map(row)] : [];
		})
	);
}

function row(r) {
	const b = make('button', { type: 'button', className: r.verdict });
	const where = [sizeText(r.size, r.screen), r.everywhere ? t('all') : r.route, r.mix && t('inMix')].filter(Boolean).join(' · ');
	const what = make('span', { className: 'what' });
	what.append(make('b', { textContent: t(r.verdict) }), ` ${kind(r.kind)} `, make('bdi', { textContent: r.label }));
	if (r.note) what.append(make('span', { className: 'said', textContent: r.note, dir: 'auto' }));
	what.append(make('small', { textContent: where }));
	b.append(make('span', { className: 'n', textContent: numberOf(store.list, r) }), what);
	b.onpointerenter = b.onfocus = () => (pointed = keyOf(r));
	b.onpointerleave = b.onblur = () => (pointed = '');
	b.disabled = !protos.some((p) => p.id === r.proto);
	b.onclick = () => revisit(r);
	return b;
}

/** Goes back to where a rating was made, and waits for the page to draw it. */
async function revisit(r) {
	drop();
	store.size = r.size;
	store.screen = r.screen ?? null;
	// Use the place that already shows this prototype, else bring it into the first one.
	const moved = !panes.some((x) => x.proto.id === r.proto);
	if (moved) choose(0, r.proto);
	else {
		save();
		showControls();
	}
	const pane = panes.find((x) => x.proto.id === r.proto);
	const stays = r.everywhere && !moved;
	if (!stays && (moved || route(pane) !== r.route)) open(pane, pane.proto, r.route);
	let el = null;
	for (let i = 0; i < 30 && !el; i++) {
		await new Promise((done) => setTimeout(done, 100));
		if (!panes.includes(pane) || pane.proto.id !== r.proto) return; // taken off the board meanwhile
		if (doc(pane)?.body && (stays || route(pane) === r.route)) el = find(doc(pane), r.selector);
	}
	picked = { pane, el, chain: chainFor(el, r), rating: r, before: r, key: keyOf(r) };
	center();
	showForm();
	$('part').focus();
}

/** Every prototype on offer, plus any that has ratings but was not opened this time. */
const titles = () => ({
	...Object.fromEntries(protos.map((p) => [p.id, p.title])),
	...Object.fromEntries(
		store.list.filter((r) => !protos.some((p) => p.id === r.proto)).map((r) => [r.proto, r.proto])
	)
});
const today = () => new Date().toLocaleDateString('en-CA');
const text = () => asMarkdown(store.list, titles(), today());

/** Browsers offer the clipboard only on https and localhost, so a phone needs the old way. */
async function copy(words) {
	try {
		await navigator.clipboard.writeText(words);
		return true;
	} catch {
		const focused = document.activeElement;
		const area = make('textarea', { value: words, readOnly: true, className: 'sr' });
		(document.querySelector('dialog[open]') ?? document.body).append(area);
		area.select();
		const done = document.execCommand('copy');
		area.remove();
		focused?.focus();
		return done;
	}
}
$('copy').onclick = async () => say(t((await copy(text())) ? 'copied' : 'noCopy'));
$('download').onclick = () => {
	const href = URL.createObjectURL(new Blob([text()], { type: 'text/markdown' }));
	make('a', { href, download: `prototype-review-${today()}.md` }).click();
	setTimeout(() => URL.revokeObjectURL(href), 1000);
};
$('clear').onclick = () => {
	if (!confirm(t('sure'))) return;
	drop();
	edit(() => []);
};

// ---------- Open on the phone ----------
/** Asks the server whether the network may open this page, or tells it with `on`. */
async function share(on) {
	const asked = on === undefined ? undefined : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ on }) };
	let state;
	try {
		const answer = await fetch('share', asked);
		if (!answer.ok) throw new Error(`The server said ${answer.status}`);
		state = await answer.json();
	} catch (error) {
		console.warn('Sharing failed.', error);
		state = { url: null, error: 'noShare' };
	}
	showShare(state);
}
/**
 * The link opens what is on the board now: this page's language, the first prototype and its screen.
 * That part comes after a #, so it stays in the browser and the server's own address is unchanged.
 */
function linkTo(url) {
	const [pane] = panes;
	if (!pane) return url;
	const start = `${url}#${lang}.${protos.indexOf(pane.proto)}`;
	const full = `${start}.${encodeURI(route(pane)).replaceAll('#', '%23')}`;
	return full.length <= LONGEST ? full : start; // without the screen, when its address is too long for the code
}
/** What such a link asked for, once: after a reload the phone stays with what it was showing. */
function arrival() {
	const asked = /^#(ar|en)\.(\d+)(?:\.(.*))?$/.exec(location.hash);
	if (!asked) return null;
	history.replaceState(null, '', location.pathname);
	const [, language, place, at = ''] = asked;
	try {
		return { language, place: Number(place), at: decodeURIComponent(at) };
	} catch {
		return { language, place: Number(place), at: '' }; // a link that was cut or changed on the way
	}
}
function showShare({ url: address, error }) {
	const url = address && linkTo(address);
	$('share').classList.toggle('on', !!url);
	$('share').lastElementChild.dataset.t = url ? 'sharing' : 'share';
	$('share').lastElementChild.textContent = t(url ? 'sharing' : 'share');
	$('shared').hidden = !url;
	$('sharestate').textContent = t(url ? 'scan' : (error ?? 'opening'));
	if (!url) return;
	$('url').textContent = url;
	$('opens').textContent = panes[0]?.proto.title ?? '';
	$('opensat').textContent = panes[0] ? route(panes[0]) : '';
	$('port').textContent = new URL(url).port || '80';
	const rows = qr(url);
	const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
	path.setAttribute('d', rows.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join(''));
	// A code needs an empty edge of four squares to be found.
	$('qr').setAttribute('viewBox', `-4 -4 ${rows.length + 8} ${rows.length + 8}`);
	$('qr').setAttribute('aria-label', `QR: ${url}`);
	$('qr').replaceChildren(path);
}
$('share').onclick = () => {
	$('sharebox').showModal();
	// Asking again also gives a new address after the computer moved to another network.
	share(true);
};
$('stop').onclick = async () => {
	await share(false);
	$('sharebox').close();
};
$('copylink').onclick = async () => {
	$('sharestate').textContent = t((await copy($('url').textContent)) ? 'linkCopied' : 'noLink');
};
// For browsers without `closedby`: a click on the dialog itself is a click outside its content.
$('sharebox').onclick = (e) => {
	const r = $('sharebox').getBoundingClientRect();
	const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
	if (e.target === $('sharebox') && !inside) $('sharebox').close();
};

// ---------- The phone's floating button ----------
function setMode(next) {
	document.querySelector(`[name=mode][value=${next}]`).checked = true;
	hovered = null;
	setTool('tap');
	showFloat();
	showControls();
}
function setTool(next) {
	document.querySelector(`[name=tool][value=${next}]`).checked = true;
	document.body.classList.toggle('boxing', next === 'box');
}
function showFloat() {
	const rating = mode() === 'rate';
	const [mark, word] = $('review').children;
	$('tools').hidden = !rating;
	word.hidden = !rating;
	mark.firstElementChild.setAttribute('href', rating ? '#i-drop' : '#i-change');
	$('review').setAttribute('aria-label', t(rating ? 'finish' : 'start'));
	$('float').classList.toggle('left', store.float.left);
	$('float').style.setProperty('--y', store.float.y);
}
$('review').onclick = () => {
	const next = mode() === 'rate' ? 'browse' : 'rate';
	setMode(next);
	say(next === 'rate' ? t('hintTap') : '');
};
// The arrow keys move it too, for anyone who can't drag.
$('review').onkeydown = (e) => {
	const { left, y } = store.float;
	const to = { ArrowLeft: { left: true, y }, ArrowRight: { left: false, y }, ArrowUp: { left, y: Math.max(y - 0.05, 0) }, ArrowDown: { left, y: Math.min(y + 0.05, 0.95) } }[e.key];
	if (!to) return;
	e.preventDefault();
	store.float = to;
	showFloat();
	save();
};
$('tool').onchange = (e) => {
	setTool(e.target.value);
	say(t(e.target.value === 'box' ? 'hintBox' : 'hintTap'));
};
$('design').onchange = (e) => {
	choose(0, e.target.value);
	say(panes[0].proto.title); // nothing else on a phone names the prototype
};
$('openlist').onclick = () => {
	setTool('tap');
	if (link === 'ok') say(''); // it would lie over the menu
	document.body.classList.add('listing');
	panelLabel();
	$('panel').focus();
};
function closeList() {
	document.body.classList.remove('listing');
	panelLabel();
	$('openlist').focus();
	track();
}
/** The X on the phone's panel. A rating is saved as it is made, so closing keeps it. Cancel undoes it. */
$('shut').onclick = () => {
	if (!picked) return closeList();
	const rated = !!picked.key;
	drop();
	if (rated) saySaved();
};
$('follow').onchange = (e) => {
	store.follow = e.target.checked;
	followed = -1; // switched on: go to where the computer is now, once the list is closed
	save();
};
{
	const float = $('float');
	let from = null; // where the finger went down
	let moved = false;
	float.addEventListener('pointerdown', (e) => {
		if (!e.isPrimary) return;
		from = { x: e.clientX, y: e.clientY };
		moved = false;
	});
	float.addEventListener('pointermove', (e) => {
		if (!from || !e.isPrimary) return;
		const [x, y] = [e.clientX - from.x, e.clientY - from.y];
		if (!moved && Math.hypot(x, y) < 8) return; // still a tap
		if (!moved) float.setPointerCapture(e.pointerId);
		moved = true;
		float.style.translate = `${x}px ${y}px`;
	});
	const end = (e) => {
		if (!from || !e.isPrimary) return;
		from = null;
		if (!moved) return;
		const r = float.getBoundingClientRect();
		float.style.translate = '';
		store.float = { left: r.left + r.width / 2 < innerWidth / 2, y: Math.min(Math.max(r.top / innerHeight, 0), 1) };
		showFloat();
		save();
	};
	float.addEventListener('pointerup', end);
	float.addEventListener('pointercancel', end);
	// Letting go after a drag is not a tap on what is under the finger.
	float.addEventListener(
		'click',
		(e) => {
			if (!moved) return;
			moved = false;
			e.preventDefault();
			e.stopPropagation();
		},
		true
	);
}
/** A phone starts by looking around, and its messages lie over the prototype instead of in the panel. */
function adapt() {
	document.body.classList.remove('listing');
	if (narrow.matches) document.body.append($('status'));
	else document.querySelector('#side footer').prepend($('status'));
	document.querySelector(`[name=mode][value=${narrow.matches ? 'browse' : 'rate'}]`).checked = true;
	setTool('tap');
	showFloat();
	panelLabel();
}

// ---------- Controls ----------
function panelLabel() {
	const wide = !narrow.matches && document.body.classList.contains('wide');
	$('panel').textContent = t(wide ? 'show' : 'hide');
	$('panel').setAttribute('aria-expanded', !wide);
}
function showControls() {
	const several = panes.length > 1;
	document.body.classList.toggle('several', several);
	$('which').hidden = several; // each one has its own menu then
	$('proto').value = $('design').value = panes[0].proto.id;
	$('switch').hidden = protos.length < 2;
	for (const pane of panes) {
		pane.select.value = pane.proto.id;
		pane.select.setAttribute('aria-label', t('proto'));
		pane.close.title = t('close');
		pane.close.setAttribute('aria-label', `${t('close')}: ${pane.proto.title}`);
	}
	$('compare').hidden = protos.length < 2;
	$('compare').disabled = panes.length === protos.length;
	$('compare').lastElementChild.textContent = t(several ? 'add' : 'compare');
	$('whole').hidden = several; // it would not say which page
	for (const input of document.querySelectorAll('[name=size]')) {
		input.checked = input.value === store.size;
		input.parentElement.lastElementChild.textContent = sizeText(input.value, input.checked && store.screen);
	}
	$('hint').textContent = t(mode() === 'rate' ? 'hintRate' : 'hintBrowse');
	fit();
}
function showText() {
	setLang(store.lang);
	document.documentElement.lang = lang;
	document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
	document.title = t('title');
	for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
	form.elements.note.placeholder = t('noteHint');
	$('shut').setAttribute('aria-label', t('closeBox'));
	$('reasons').replaceChildren(
		...Object.keys(REASONS).map((key) =>
			make('label', {}, make('input', { type: 'checkbox', name: 'reason', value: key }), reason(key))
		)
	);
	panelLabel();
	showFloat();
	$('share').lastElementChild.textContent = t($('share').classList.contains('on') ? 'sharing' : 'share');
}

$('proto').onchange = (e) => choose(0, e.target.value);
$('compare').onclick = () => {
	const rest = protos.filter((p) => !store.shown.includes(p.id));
	const next = rest.find((p) => p.set === panes[0].proto.set) ?? rest[0];
	show([...store.shown, next.id]);
	panes.at(-1).el.scrollIntoView({ inline: 'nearest' });
};
narrow.addEventListener('change', () => {
	adapt();
	if (protos.length) show(store.shown);
});
// A click too, because pressing the size that is already chosen leaves a rating's real screen for the usual one.
$('size').onchange = $('size').onclick = ({ target }) => {
	if (target.name !== 'size' || (target.value === store.size && !store.screen)) return;
	store.size = target.value;
	store.screen = null;
	save();
	drop();
	showControls();
};
$('mode').onchange = () => setMode(mode());
$('panel').onclick = () => {
	if (narrow.matches) return closeList();
	document.body.classList.toggle('wide');
	panelLabel();
};
$('lang').onclick = () => {
	store.lang = lang === 'ar' ? 'en' : 'ar';
	save();
	drop();
	say('');
	showText();
	showControls();
	showList();
};
new ResizeObserver(() => {
	fit();
	// The sheet just took some of the room, so bring the part being rated back into view.
	if (narrow.matches && picked) center();
}).observe($('canvas'));
load();
const asked = arrival();
if (asked) store.lang = asked.language;
$('follow').checked = store.follow;
showText();
adapt();
join();
try {
	protos = await (await fetch('prototypes.json')).json();
} catch (error) {
	console.error(error);
	say(t('failed'));
}
if (protos.length) {
	$('proto').append(...options());
	$('design').append(...options());
	const wanted = protos[asked?.place];
	show(wanted ? [wanted.id] : store.shown);
	const last = asked ? null : lastPlace();
	if (wanted && asked.at) open(panes[0], wanted, asked.at);
	else if (last?.proto === panes[0].proto.id) open(panes[0], panes[0].proto, last.route);
	showList();
	outline();
}
if (!narrow.matches) share(); // still open to the network after a reload?
