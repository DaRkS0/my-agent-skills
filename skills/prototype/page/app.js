import { chainOf, find, isShared, kindOf, labelOf, partIn, selectorOf } from './picker.js';
import { asMarkdown, keyOf, onPage, put, REASONS, remove, VERDICTS } from './ratings.js';
import { kind, lang, reason, setLang, t } from './text.js';

const $ = (id) => document.getElementById(id);
const make = (tag, props = {}, ...kids) => {
	const el = Object.assign(document.createElement(tag), props);
	el.append(...kids);
	return el;
};
const frame = $('frame');
const form = $('form');
const SIZES = { desktop: [1440], phone: [390, 844], small: [360, 780] };

// ---------- What is remembered ----------
const KEY = 'prototype-review';
let store = { list: [], lang: 'ar', size: 'desktop', proto: '' };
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
	$('status').textContent = text;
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

function fit() {
	const [width, height] = SIZES[store.size];
	const css = getComputedStyle($('canvas'));
	const roomX = $('canvas').clientWidth - parseFloat(css.paddingLeft) * 2;
	const roomY = $('canvas').clientHeight - parseFloat(css.paddingTop) * 2;
	const scale = Math.min(1, roomX / width, height ? roomY / height : 1);
	const tall = height ?? roomY / scale;
	const stage = $('stage').style;
	stage.width = `${width}px`;
	stage.height = `${tall}px`;
	stage.transform = `scale(${scale})`;
	// The box keeps its full size after scaling, so give the extra room back.
	stage.marginRight = `${width * (scale - 1)}px`;
	stage.marginBottom = `${tall * (scale - 1)}px`;
	stage.setProperty('--scale', scale);
}

// ---------- Picking ----------
let hovered = null;
let picked = null; // { el, chain, rating }: el is null for a saved part that is not on the page

function watch(win) {
	const rating = () => mode() === 'rate';
	const isEl = (x) => x?.nodeType === 1;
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
				if (type !== 'pointerdown' || e.button !== 0 || !isEl(e.target)) return;
				if (!settle()) return;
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

/** Before moving to another part: saves a finished rating, and holds on to an unfinished one. */
function settle() {
	if (!picked) return true;
	const { verdict, reasons, note, mix } = typed();
	if (verdict) keep();
	else if (reasons.length || note || mix) {
		say(t('first'));
		return false;
	}
	return true;
}

function pick(el, chain = chainOf(el), carry = {}) {
	const found = describe(el);
	const old = onPage(store.list, found).find((r) => r.selector === found.selector);
	const blank = { ...found, reasons: [], note: '', mix: false, ...carry, everywhere: isShared(el) };
	picked = { el, chain, rating: old ?? blank, oldKey: old && keyOf(old) };
	showForm();
}

function drop() {
	picked = null;
	showForm();
}

function showForm() {
	form.hidden = !picked;
	$('idle').hidden = !!picked;
	if (!picked) return;
	const { rating, oldKey } = picked;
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
	$('delete').hidden = !oldKey;
	$('side').scrollTop = 0;
	say('');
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
				pick(x, chain, typed());
				$('chain').children[chain.indexOf(x)].focus();
			};
			b.onpointerenter = () => (hovered = x);
			b.onpointerleave = () => (hovered = null);
			return b;
		})
	);
}

form.addEventListener('submit', (e) => {
	e.preventDefault();
	keep();
});
function keep() {
	const rating = { ...picked.rating, ...typed(), everywhere: form.elements.everywhere.checked };
	store.list = put(store.list, rating, picked.oldKey);
	drop();
	showList();
	if (save()) say(t('saved'));
}
$('cancel').onclick = drop;
$('delete').onclick = () => {
	store.list = remove(store.list, picked.oldKey);
	drop();
	showList();
	if (save()) say(t('removed'));
};
$('whole').onclick = () => pick(doc().body);

function onKey(e) {
	if (e.key === 'Escape' && picked) drop();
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
		place(box, mine[i] && find(doc(), mine[i].selector));
	});
}

// ---------- The list ----------
function showList() {
	const { list } = store;
	$('none').hidden = list.length > 0;
	$('count').textContent = list.length
		? `(${VERDICTS.map((v) => `${t(v)} ${list.filter((r) => r.verdict === v).length}`).join('، ').replaceAll('،', lang === 'ar' ? '،' : ',')})`
		: '';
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
	b.append(make('b', { textContent: t(r.verdict) }), ` ${kind(r.kind)} `, make('bdi', { textContent: r.label }));
	if (r.note) b.append(make('small', { textContent: r.note, dir: 'auto' }));
	b.append(make('small', { textContent: where }));
	b.disabled = !protos.some((p) => p.id === r.proto);
	b.onclick = () => revisit(r);
	return b;
}

/** Goes back to where a rating was made, and waits for the page to draw it. */
async function revisit(r) {
	if (!settle()) return;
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
	picked = { el, chain: el ? chainOf(el) : [], rating: r, oldKey: keyOf(r) };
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
	fit();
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
addEventListener('resize', fit);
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
