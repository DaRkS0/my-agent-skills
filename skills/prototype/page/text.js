// The page's words, Arabic first. `kinds` names a part by its tag or role.
const words = {
	ar: {
		title: 'تقييم التصميمات', proto: 'التصميم', compare: 'مقارنة', add: 'ضيف تصميم', close: 'شيله من المقارنة', size: 'المقاس', desktop: 'كمبيوتر', phone: 'موبايل', small: 'موبايل صغير',
		mode: 'الوضع', browse: 'تصفّح', rate: 'تقييم', other: 'English', hide: 'إخفاء القايمة', show: 'إظهار القايمة',
		hintRate: 'اضغط على أي جزء في التصميم عشان تقيّمه.', hintBrowse: 'دلوقتي بتتصفّح. حوّل لوضع التقييم عشان تختار جزء.',
		page: 'قيّم الصفحة كلها', widen: 'كبّر أو صغّر الاختيار', verdict: 'رأيك', keep: 'عاجبني', change: 'يتعدّل', drop: 'مش عاجبني',
		why: 'السبب', note: 'ملاحظة', noteHint: 'مثلًا: خلّي الأيقونات أكبر', mix: 'خده في الميكس', everywhere: 'نفس الرأي في كل الصفحات',
		done: 'تم', cancel: 'إلغاء', del: 'حذف', list: 'القايمة', none: 'لسه مفيش تقييمات. أول ما تحفظ واحد هيظهر هنا.',
		copy: 'نسخ القايمة', download: 'تنزيل ملف', clear: 'مسح الكل', sure: 'تمسح كل التقييمات؟ مش هينفع ترجّعها.',
		copied: 'القايمة اتنسخت. الصقها في الشات.', noCopy: 'النسخ ماشتغلش. استخدم «تنزيل ملف».', saved: 'اتحفظ', removed: 'اتحذف',
		gone: 'الجزء ده مش ظاهر في الصفحة دلوقتي. ممكن يكون جوه نافذة لازم تفتحها.',
		noStore: 'المتصفح مانع الحفظ. انسخ القايمة قبل ما تقفل الصفحة.', failed: 'التصميمات ما اتحمّلتش. اتأكد إن السيرفر شغال وحدّث الصفحة.',
		inMix: 'في الميكس', all: 'كل الصفحات'
	},
	en: {
		title: 'Prototype review', proto: 'Prototype', compare: 'Compare', add: 'Add a prototype', close: 'Remove from the comparison', size: 'Size', desktop: 'Desktop', phone: 'Phone', small: 'Small phone',
		mode: 'Mode', browse: 'Browse', rate: 'Rate', other: 'العربية', hide: 'Hide list', show: 'Show list',
		hintRate: 'Click any part of the design to rate it.', hintBrowse: 'You are browsing. Switch to Rate to pick a part.',
		page: 'Rate the whole page', widen: 'Pick a bigger or smaller part', verdict: 'Your view', keep: 'Like it', change: 'Change it', drop: 'Dislike it',
		why: 'Why', note: 'Note', noteHint: 'For example: make the icons bigger', mix: 'Take it into the mix', everywhere: 'Same on every page',
		done: 'Done', cancel: 'Cancel', del: 'Delete', list: 'List', none: 'No ratings yet. The first one you save shows up here.',
		copy: 'Copy list', download: 'Download file', clear: 'Clear all', sure: 'Delete every rating? This cannot be undone.',
		copied: 'List copied. Paste it into the chat.', noCopy: 'Copying failed. Use "Download file".', saved: 'Saved', removed: 'Deleted',
		gone: 'This part is not on the page right now. It may be inside a window you need to open.',
		noStore: 'The browser blocks saving. Copy the list before you close this page.', failed: 'The prototypes did not load. Check that the server is running, then reload.',
		inMix: 'In the mix', all: 'Every page'
	}
};
const reasons = {
	ar: { colour: 'الألوان', spacing: 'المسافات', type: 'الخط وحجمه', layout: 'الترتيب', crowded: 'زحمة', empty: 'فاضي', motion: 'الحركة', wording: 'الكلام', unclear: 'مش واضح' },
	en: { colour: 'Colours', spacing: 'Spacing', type: 'Font and size', layout: 'Layout', crowded: 'Crowded', empty: 'Empty', motion: 'Motion', wording: 'Wording', unclear: 'Unclear' }
};
const kinds = {
	page: 'الصفحة كلها', nav: 'شريط تنقّل', header: 'أعلى الصفحة', footer: 'أسفل الصفحة', main: 'المحتوى', sidebar: 'الجانب', section: 'قسم',
	card: 'كارت', button: 'زرار', link: 'لينك', heading: 'عنوان', image: 'صورة', field: 'خانة', form: 'فورم', table: 'جدول', list: 'قايمة',
	'list item': 'عنصر في قايمة', text: 'نص', dialog: 'نافذة', box: 'جزء'
};

export let lang = 'ar';
export const setLang = (next) => (lang = next);
export const t = (key) => words[lang][key];
export const reason = (key) => reasons[lang][key];
export const kind = (key) => (lang === 'ar' ? kinds[key] : key[0].toUpperCase() + key.slice(1));
