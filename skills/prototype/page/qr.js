// A QR code for a short address, drawn here so that the address never leaves this computer.
// Only what that needs: bytes, versions 1 to 5 at the lowest error correction, and one fixed mask.
const SIZES = [[19, 7], [34, 10], [55, 15], [80, 20], [108, 26]]; // bytes of data and of correction, by version
/** The longest text that fits, in bytes. */
export const LONGEST = SIZES.at(-1)[0] - 2;
const FORMAT = '111011111000100'; // the lowest correction with mask 0

// Arithmetic in the field the correction bytes are defined in.
const EXP = [];
const LOG = [];
for (let i = 0, x = 1; i < 255; i++) {
	EXP[i] = x;
	LOG[x] = i;
	x <<= 1;
	if (x > 255) x ^= 0x11d;
}
const times = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

function correction(data, count) {
	let divisor = [1];
	for (let i = 0; i < count; i++) {
		const next = [...divisor, 0];
		divisor.forEach((c, j) => (next[j + 1] ^= times(c, EXP[i])));
		divisor = next;
	}
	const rest = [...data, ...Array(count).fill(0)];
	for (let i = 0; i < data.length; i++) {
		const lead = rest[i];
		divisor.forEach((c, j) => (rest[i + j] ^= times(c, lead)));
	}
	return rest.slice(data.length);
}

/** The code as rows of true (dark) and false (light), without the empty edge it needs around it. */
export function qr(text) {
	const bytes = [...new TextEncoder().encode(text)];
	const version = SIZES.findIndex(([room]) => bytes.length + 2 <= room) + 1;
	if (!version) throw new Error('Too long for this QR code.');
	const [room, extra] = SIZES[version - 1];
	const bin = (n, width) => n.toString(2).padStart(width, '0');
	const head = `0100${bin(bytes.length, 8)}${bytes.map((b) => bin(b, 8)).join('')}0000`;
	const data = head.match(/.{8}/g).map((b) => parseInt(b, 2));
	for (let i = 0; data.length < room; i++) data.push(i % 2 ? 0x11 : 0xec);
	const bits = [...data, ...correction(data, extra)].map((b) => bin(b, 8)).join('');

	const size = 17 + 4 * version;
	const rows = Array.from({ length: size }, () => Array(size).fill(null));
	const set = (r, c, dark) => {
		if (rows[r]?.[c] !== undefined) rows[r][c] = dark;
	};
	const square = (row, col, reach, isDark) => {
		for (let r = -reach; r <= reach; r++)
			for (let c = -reach; c <= reach; c++) set(row + r, col + c, isDark(Math.max(Math.abs(r), Math.abs(c))));
	};
	for (let i = 0; i < size; i++) {
		set(6, i, i % 2 === 0);
		set(i, 6, i % 2 === 0);
	}
	for (const [r, c] of [[3, 3], [3, size - 4], [size - 4, 3]]) square(r, c, 4, (ring) => ring !== 2 && ring !== 4);
	if (version > 1) square(size - 7, size - 7, 2, (ring) => ring !== 1);
	[...FORMAT].forEach((bit, i) => {
		const dark = bit === '1';
		if (i < 8) set(8, i < 6 ? i : i + 1, dark);
		else set(i === 8 ? 7 : 14 - i, 8, dark);
		if (i < 7) set(size - 1 - i, 8, dark);
		else set(8, size - 15 + i, dark);
	});
	set(size - 8, 8, true);

	// The data fills what is left, two columns at a time from the right, going up and then down.
	let at = 0;
	let up = true;
	for (let right = size - 1; right > 0; right -= 2) {
		if (right === 6) right = 5;
		for (let i = 0; i < size; i++) {
			const r = up ? size - 1 - i : i;
			for (const c of [right, right - 1])
				if (rows[r][c] === null) rows[r][c] = (bits[at++] === '1') !== ((r + c) % 2 === 0);
		}
		up = !up;
	}
	return rows;
}
