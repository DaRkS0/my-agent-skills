import { chainOf, find, isShared, kindOf, labelOf, partIn, selectorOf } from './picker.js';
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
const frame = $('frame');
const form = $('form');
const SIZES = { desktop: [1440], phone: [390, 844], small: [360, 780] };
const narrow = matchMedia('(max-width: 800px)'); // the same width as in style.css

// ---------- What is remembered ----------
const KEY = 'prototype-review';
let store = { list: [], lang: 'ar', size: narrow.matches ? 'phone' : 'desktop', proto: '' };
function load() {
	try {
		store = { ...store, ...JSON.parse(localStorage.getItem(KEY)) };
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
function say(text) {
	if ($('status').textContent !== text) $('status').textContent = text;
}

// ---------- The prototype in the frame ----------
let protos = [];
const proto = () => protos.find((p) => p.id === store.proto) ?? protos[0];
const mode = () => document.querySelector('[name=mode]:checked').value;
const doc = () => frame.contentDocument;

function route() {
	const { pathname, hash } = frame.contentWindow.location;
	return pathname.replace(proto().base, '').replace(/^index\.html$/, '') + hash || '/';
}
const here = () => ({ proto: proto().id, route: route(), size: store.size });

function open(at) {
	frame.src = proto().base + (at === '/' ? '' : at);
}

let scaleNow = 1;
function fit() {
	const [width, full] = SIZES[store.size];
	// On a narrow screen, fill the width and let the prototype scroll, so its text stays readable.
	const height = narrow.matches ? undefined : full;
	const css = getComputedStyle($('canvas'));
	const roomX = $('canvas').clientWidth - parseFloat(css.paddingLeft) * 2;
	const roomY = $('canvas').clientHeight - parseFloat(css.paddingTop) * 2;
	const scale = Math.min(1, roomX / width, height ? roomY / height : 1);
	const tall = height ?? roomY / scale;
	$('stage').classList.toggle('phone', !!full && !narrow.matches);
	const stage = $('stage').style;
	stage.width = `${width}px`;
	stage.height = `${tall}px`;
	stage.transform = `scale(${scale})`;
	// The box keeps its full size after scaling, so give the extra room back.
	stage.marginRight = `${width * (scale - 1)}px`;
	stage.marginBottom = `${tall * (scale - 1)}px`;
	stage.setProperty('--scale', scale);
	scaleNow = scale;
}

// ---------- Picking ----------
let hovered = null;
let pointed = ''; // the key of the rating whose row is under the pointer or has the focus
// { el, chain, rating, before, key }. `el` is null for a saved part that is not on the page, `before` is
// the rating the part had when it was picked, and `key` is where the list holds it now.
let picked = null;

function watch(win) {
	const rating = () => mode() === 'rate';
	const isEl = (x) => x?.nodeType === 1;
	let start = null; // where a finger went down
	win.addEventListener(
		'pointermove',
		(e) => {
			hovered = rating() && isEl(e.target) ? partIn(chainOf(e.target)) : null;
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
				pick(partIn(chain), chain);
			},
			true
		);
	}
	win.addEventListener('keydown', onKey);
}

function describe(el) {
	const root = doc().documentElement;
	return {
		...here(),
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

function pick(el, chain = chainOf(el), carry = {}) {
	const found = describe(el);
	const old = onPage(store.list, found).find((r) => r.selector === found.selector);
	const blank = { ...found, reasons: [], note: '', mix: false, ...carry, everywhere: isShared(el) };
	picked = { el, chain, rating: old ?? blank, before: old, key: old && keyOf(old) };
	showForm();
	if (!old && carry.verdict) keep();
}

function drop() {
	picked = null;
	showForm();
}

function showForm() {
	form.hidden = !picked;
	$('idle').hidden = !!picked;
	$('acts').hidden = !picked;
	$('export').hidden = !!picked;
	document.body.classList.toggle('rating', !!picked);
	if (!picked) return;
	const { rating, before } = picked;
	document.body.classList.remove('wide');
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
	const { el, chain } = picked;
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
				pick(x, chain, carry);
				$('chain').children[chain.indexOf(x)].focus();
			};
			b.onpointerenter = () => (hovered = x);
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
	store.list = put(store.list, rating, picked.key);
	picked.key = keyOf(rating);
	showList();
	if (save()) say(t('saved'));
}
/** Puts the list back to how it was when the part was picked. */
function undo() {
	const { before, key } = picked;
	if (!key) return;
	store.list = before ? put(store.list, before, key) : remove(store.list, key);
	showList();
	save();
}
form.addEventListener('input', () => {
	showMore();
	keep();
});
form.addEventListener('submit', (e) => {
	e.preventDefault();
	drop();
	say(t('saved'));
});
function cancel() {
	undo();
	drop();
}
$('cancel').onclick = cancel;
$('delete').onclick = () => {
	store.list = remove(store.list, picked.key);
	drop();
	showList();
	if (save()) say(t('removed'));
};
$('whole').onclick = () => pick(doc().body);

function onKey(e) {
	if (e.key === 'Escape' && picked) cancel();
}
addEventListener('keydown', onKey);

// ---------- Outlines over the prototype ----------
function place(box, el) {
	const r = el?.isConnected ? el.getBoundingClientRect() : null;
	box.hidden = !r || (!r.width && !r.height);
	if (box.hidden) return;
	box.style.transform = `translate(${r.left}px, ${r.top}px)`;
	box.style.width = `${r.width}px`;
	box.style.height = `${r.height}px`;
	// Its number sits beside the corner, but never outside the frame. In pixels of this page.
	box.style.setProperty('--x', `${Math.max(-r.left * scaleNow, -27)}px`);
	box.style.setProperty('--y', `${Math.max(-r.top * scaleNow, -8)}px`);
}
const pool = [];
/** Every frame, because prototypes redraw, scroll and animate without telling this page. */
function outline() {
	requestAnimationFrame(outline);
	if (!protos.length || !doc()?.body) return;
	const rating = mode() === 'rate';
	// A redraw replaces the element; find its new copy.
	if (picked && !picked.el?.isConnected) {
		const before = picked.el;
		picked.el = find(doc(), picked.rating.selector);
		picked.chain = picked.el ? chainOf(picked.el) : [];
		if (picked.el !== before) showChain();
	}
	place($('hover'), rating && hovered !== picked?.el ? hovered : null);
	place($('picked'), picked?.el);
	const mine = rating ? onPage(store.list, here()) : [];
	while (pool.length < mine.length) {
		const box = make('div');
		pool.push(box);
		$('marks').prepend(box);
	}
	pool.forEach((box, i) => {
		box.className = mine[i]?.verdict ?? '';
		if (mine[i]) {
			box.dataset.n = numberOf(store.list, mine[i]);
			box.classList.toggle('lit', keyOf(mine[i]) === pointed);
		}
		place(box, mine[i] && find(doc(), mine[i].selector));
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
	const where = [t(r.size), r.everywhere ? t('all') : r.route, r.mix && t('inMix')].filter(Boolean).join(' · ');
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
	const moved = r.proto !== proto().id;
	store.proto = r.proto;
	store.size = r.size;
	save();
	showControls();
	const shown = r.everywhere && !moved;
	if (!shown && (moved || route() !== r.route)) open(r.route);
	let el = null;
	for (let i = 0; i < 30 && !el; i++) {
		await new Promise((done) => setTimeout(done, 100));
		if (doc()?.body && (shown || route() === r.route)) el = find(doc(), r.selector);
	}
	el?.scrollIntoView({ block: 'center' });
	picked = { el, chain: el ? chainOf(el) : [], rating: r, before: r, key: keyOf(r) };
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

$('copy').onclick = async () => {
	try {
		await navigator.clipboard.writeText(text());
		say(t('copied'));
	} catch (error) {
		console.warn('Copy failed.', error);
		say(t('noCopy'));
	}
};
$('download').onclick = () => {
	const href = URL.createObjectURL(new Blob([text()], { type: 'text/markdown' }));
	make('a', { href, download: `prototype-review-${today()}.md` }).click();
	setTimeout(() => URL.revokeObjectURL(href), 1000);
};
$('clear').onclick = () => {
	if (!confirm(t('sure'))) return;
	store.list = [];
	drop();
	showList();
	save();
};

// ---------- Controls ----------
function panelLabel() {
	const wide = document.body.classList.contains('wide');
	$('panel').textContent = t(wide ? 'show' : 'hide');
	$('panel').setAttribute('aria-expanded', !wide);
}
function showControls() {
	$('proto').value = proto().id;
	document.querySelector(`[name=size][value=${store.size}]`).checked = true;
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
	$('reasons').replaceChildren(
		...Object.keys(REASONS).map((key) =>
			make('label', {}, make('input', { type: 'checkbox', name: 'reason', value: key }), reason(key))
		)
	);
	panelLabel();
}

$('proto').onchange = (e) => {
	const before = proto();
	const hash = frame.contentWindow.location.hash;
	store.proto = e.target.value;
	save();
	drop();
	// Prototypes of one set share their page addresses, so the same screen stays open to compare.
	open(proto().set === before.set ? hash : '');
};
$('size').onchange = (e) => {
	store.size = e.target.value;
	save();
	drop();
	fit();
};
$('mode').onchange = () => {
	hovered = null;
	showControls();
};
$('panel').onclick = () => {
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
	if (narrow.matches) picked?.el?.scrollIntoView({ block: 'center' });
}).observe($('canvas'));
// Rated in another tab: take its list, so saving here does not wipe it.
addEventListener('storage', (e) => {
	if (e.key !== KEY) return;
	store.list = JSON.parse(e.newValue)?.list ?? [];
	showList();
});
frame.addEventListener('load', () => {
	hovered = null;
	watch(frame.contentWindow);
	frame.contentWindow.addEventListener('hashchange', drop);
});

load();
showText();
try {
	protos = await (await fetch('prototypes.json')).json();
} catch (error) {
	console.error(error);
	say(t('failed'));
}
if (protos.length) {
	$('proto').append(...protos.map((p) => new Option(`${p.id.split('/').at(-1)} (${p.title})`, p.id)));
	store.proto = proto().id;
	showControls();
	showList();
	open('');
	outline();
}
