// The list of ratings: how one is keyed, and the text that goes back to the agent. No DOM in here.
export const VERDICTS = ['keep', 'change', 'drop'];
export const REASONS = {
	colour: 'colours',
	spacing: 'spacing',
	type: 'font and text size',
	layout: 'layout and order',
	crowded: 'too crowded',
	empty: 'too empty',
	motion: 'motion',
	wording: 'wording',
	unclear: 'hard to understand'
};

/** One rating per part, per page and per screen size. A part shared by every page has one for all of them. */
export const keyOf = (r) =>
	[r.proto, r.everywhere ? '*' : r.route, r.size, r.selector, ...(r.area ? [Object.values(r.area).join()] : [])].join(' | ');

/** Adds a rating, or replaces the one it came from or the one already on that part. */
export function put(list, rating, oldKey) {
	const key = keyOf(rating);
	const same = (r) => keyOf(r) === key || keyOf(r) === oldKey;
	const at = list.findIndex(same);
	if (at < 0) return [rating, ...list];
	return list.flatMap((r, i) => (i === at ? [rating] : same(r) ? [] : [r]));
}

export const remove = (list, key) => list.filter((r) => keyOf(r) !== key);

/** Adds the ratings that another list has and this one lacks. */
export const merge = (list, other) => {
	const known = new Set(list.map(keyOf));
	return [...list, ...other.filter((r) => !known.has(keyOf(r)))];
};

/** The number shown on the page and in the list: the oldest rating of a prototype is 1. */
export function numberOf(list, rating) {
	const mine = list.filter((r) => r.proto === rating.proto);
	return mine.length - mine.indexOf(rating);
}

/** The ratings that belong on the page being shown. */
export const onPage = (list, { proto, route, size }) =>
	list.filter((r) => r.proto === proto && r.size === size && (r.everywhere || r.route === route));

const oneLine = (text) => text.replace(/\s+/g, ' ').trim();

function entry(r) {
	const lines = [`- **${r.kind}**${r.label ? ` "${oneLine(r.label)}"` : ''}`];
	if (r.area) {
		const parts = r.parts.map((p) => `${p.kind}${p.label ? ` "${oneLine(p.label)}"` : ''} (\`${p.selector}\`)`);
		lines.push(`  - Covers: ${parts.join(', ') || 'no part, only empty space'}`);
	}
	if (r.note) lines.push(`  - Note: ${oneLine(r.note)}`);
	if (r.reasons.length) lines.push(`  - Why: ${r.reasons.map((x) => REASONS[x]).join(', ')}`);
	if (r.mix) lines.push('  - Take this into the mix');
	const size = r.screen ? `${r.size} ${r.screen.width} × ${r.screen.height}` : r.size;
	const seen = [size, r.lang, r.theme].filter(Boolean).join(', ');
	lines.push(`  - Where: \`${r.route}\`${r.everywhere ? ', on every page' : ''} (${seen})`);
	lines.push(`  - Selector: \`${r.selector}\`${r.area ? ', the part the box was drawn in' : ''}`);
	if (r.area) {
		const { x, y, width, height } = r.area;
		lines.push(`  - Box, in % of that part: ${x} from its left, ${y} from its top, ${width} wide, ${height} high`);
	}
	return lines.join('\n');
}

const HEADINGS = { keep: 'Likes, keep', change: 'Change', drop: 'Dislikes, replace or remove' };

/** Markdown for pasting into chat. Headings are English, labels and notes stay as typed. */
export function asMarkdown(list, titles, date) {
	const count = (test) => list.filter(test).length;
	const out = [
		`# Prototype review, ${date}`,
		'',
		`${list.length} ratings: ${count((r) => r.verdict === 'keep')} keep, ${count((r) => r.verdict === 'change')} change, ${count((r) => r.verdict === 'drop')} drop. ${count((r) => r.mix)} marked for the mix.`,
		'',
		'Handle this list with the `prototype` skill: plan first, build after approval.'
	];
	for (const [proto, title] of Object.entries(titles)) {
		const mine = list.filter((r) => r.proto === proto);
		if (!mine.length) continue;
		out.push('', `## ${title} (\`${proto}\`)`);
		for (const verdict of VERDICTS) {
			const rows = mine.filter((r) => r.verdict === verdict);
			if (rows.length) out.push('', `### ${HEADINGS[verdict]} (${rows.length})`, '', ...rows.map(entry));
		}
	}
	return `${out.join('\n')}\n`;
}
