// One entry per screen: { label, view, mount }. The key is its address, so #/customer/home.
import { CUSTOMER, TODAY } from './data.js';
import { state, t } from './state.js';

export const ROLES = {
	customer: { label: ['Customer', 'العميل'], menu: ['customer/home', 'customer/bookings'] }
};

export const SCREENS = {
	'customer/home': {
		label: ['Home', 'الرئيسية'],
		view: () => `<h1>${t(CUSTOMER.name)}</h1>
			<p>${t(TODAY)}</p>
			<button type="button" class="action" ${state.done ? 'disabled' : ''}>${state.done ? t('Done', 'تم') : t('Confirm the booking', 'أكّد الحجز')}</button>`,
		mount: (main, { redraw, toast }) => {
			main.querySelector('.action').onclick = () => {
				state.done = true;
				redraw();
				toast(t('Booking confirmed', 'اتأكد الحجز'));
			};
		}
	},
	// No `view` yet: the page says that it is not built.
	'customer/bookings': { label: ['Bookings', 'الحجوزات'] }
};
