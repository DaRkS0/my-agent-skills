// Routes, the frame around every screen, and the prototype bar.
import { ROLES, SCREENS } from './screens.js';
import { save, state, t } from './state.js';

const $ = (id) => document.getElementById(id);
const label = (route) => t(...SCREENS[route].label);
let shown = '';
let timer;

function toast(text) {
	clearTimeout(timer);
	$('toast').textContent = text;
	timer = setTimeout(() => ($('toast').textContent = ''), 4000);
}

function draw() {
	const asked = location.hash.replace(/^#\//, '');
	const route = SCREENS[asked] ? asked : Object.keys(SCREENS)[0];
	// One address per screen, so the review finds a rating again however the screen was opened.
	if (asked !== route) history.replaceState(null, '', `#/${route}`);
	const role = route.split('/')[0];
	const screen = SCREENS[route];
	const root = document.documentElement;
	root.lang = state.lang;
	root.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
	root.dataset.theme = state.theme;

	const menu = ROLES[role].menu
		.map((r) => `<a href="#/${r}" ${r === route ? 'aria-current="page"' : ''}>${label(r)}</a>`)
		.join('');
	const body = screen.view
		? screen.view()
		: `<h1>${label(route)}</h1><p>${t('This page is not built yet.', 'الصفحة دي لسه ما اتعملتش.')}</p>`;
	$('app').innerHTML =
		`<nav class="menu" aria-label="${t('Menu', 'القائمة')}">${menu}</nav><main>${body}</main>`;
	screen.mount?.($('app').querySelector('main'), { redraw: draw, toast });

	bar(route);
	if (route !== shown) scrollTo(0, 0);
	shown = route;
	save();
}

function bar(route) {
	const groups = Object.entries(ROLES).map(([id, role]) => {
		const pages = Object.keys(SCREENS).filter((r) => r.startsWith(`${id}/`));
		return `<optgroup label="${t(...role.label)}">${pages.map((r) => `<option value="${r}" ${r === route ? 'selected' : ''}>${label(r)}</option>`).join('')}</optgroup>`;
	});
	$('proto').innerHTML =
		`<select aria-label="${t('Screen', 'الشاشة')}">${groups.join('')}</select>
		<button type="button" data-set="lang">${t('العربية', 'English')}</button>
		<button type="button" data-set="theme">${state.theme === 'dark' ? t('Light', 'فاتح') : t('Dark', 'داكن')}</button>`;
	$('proto').querySelector('select').onchange = (e) => (location.hash = `#/${e.target.value}`);
	$('proto').querySelector('[data-set=lang]').onclick = () => {
		state.lang = state.lang === 'ar' ? 'en' : 'ar';
		draw();
	};
	$('proto').querySelector('[data-set=theme]').onclick = () => {
		state.theme = state.theme === 'dark' ? 'light' : 'dark';
		draw();
	};
}

addEventListener('hashchange', draw);
draw();
