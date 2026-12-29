// One list of ratings for every screen that has this review open, such as the computer and a phone.
import { merge } from './ratings.js';

const TYPE = { 'Content-Type': 'application/json' };

/**
 * `list` and `session` are what this browser remembers. `onTake` hears every list that the server sends,
 * and `onState` hears 'ok', 'offline' or 'expired' after every exchange.
 */
export function connect({ list, session, onTake, onState, fetch = globalThis.fetch }) {
	let server = null; // its last answer
	let waiting = []; // changes the server does not have yet, as functions from one list to the next
	let busy = false;

	function take(state) {
		// A server that has just started has no ratings, so this computer gives it the ones it remembers.
		// A phone never does: its copy may be from before the computer's list was cleared.
		if (state.session !== session && !state.remote) {
			const mine = list;
			waiting = mine.length ? [(theirs) => merge(theirs, mine)] : [];
		}
		session = state.session;
		server = state;
		list = waiting.reduce((now, change) => change(now), state.list);
		onTake({ list, session, remote: state.remote, view: state.view });
	}

	async function exchange() {
		const count = server ? waiting.length : 0;
		const signal = AbortSignal.timeout(5000);
		const answer = count
			? await fetch('ratings', { method: 'POST', headers: TYPE, signal, body: JSON.stringify({ session, version: server.version, list }) })
			: await fetch(`ratings${server ? `?${server.session}.${server.version}.${server.view.n}` : ''}`, { signal });
		if (answer.status === 204) return;
		// 409: someone else was first. Take their list, put the waiting changes on top and send again.
		if (!answer.ok && answer.status !== 409) throw Object.assign(new Error('Ratings not shared'), { status: answer.status });
		const state = await answer.json();
		if (answer.ok) waiting.splice(0, count);
		take(state);
	}

	async function run() {
		if (busy) return;
		busy = true;
		try {
			do await exchange();
			while (waiting.length);
			onState('ok');
		} catch (error) {
			onState(error.status === 403 ? 'expired' : 'offline');
		} finally {
			busy = false;
		}
	}

	return {
		run,
		/** Changes the list here at once, and on the other screens as soon as they can be reached. */
		change(change) {
			list = change(list);
			waiting.push(change);
			run();
			return list;
		}
	};
}
