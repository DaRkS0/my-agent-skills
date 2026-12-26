// Language, theme and anything a click changes, kept in this browser.
const KEY = 'prototype-name'; // unique per prototype: the review serves them all from one address
// Arabic first is this starter's default. For English first: 'en' here, and lang and dir in index.html.
const seed = { lang: 'ar', theme: 'light', done: false };

function load() {
	try {
		return { ...seed, ...JSON.parse(localStorage.getItem(KEY)) };
	} catch (error) {
		console.warn('Starting over, the saved state could not be read.', error);
		return { ...seed };
	}
}
export const state = load();
export const save = () => localStorage.setItem(KEY, JSON.stringify(state));

/** Text in the current language: t('Home', 'الرئيسية') or t({ en, ar }). */
export const t = (en, ar) =>
	typeof en === 'object' ? en[state.lang] : state.lang === 'ar' ? ar : en;
