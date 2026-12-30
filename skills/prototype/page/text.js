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
		inMix: 'في الميكس', all: 'كل الصفحات',
		share: 'افتح على الموبايل', sharing: 'مفتوح للموبايل', scan: 'صوّر الكود بكاميرا الموبايل، أو افتح اللينك فيه.', opening: 'بنجهّز اللينك…',
		sameNet: 'الموبايل لازم يكون على نفس شبكة الواي فاي. أي حد معاه اللينك يقدر يشوف التصميمات ويغيّر التقييمات لحد ما توقف المشاركة.',
		firewall: 'مش بيفتح؟ ممكن الـ firewall على الكمبيوتر قافل البورت ده:', opens: 'هيفتح على:', follow: 'امشي مع الكمبيوتر', moved: 'الكمبيوتر فتح:', copyLink: 'نسخ اللينك', linkCopied: 'اللينك اتنسخ', noLink: 'النسخ ماشتغلش. حدّد اللينك وانسخه.',
		stop: 'وقّف المشاركة', closeBox: 'إغلاق', 'no-network': 'الكمبيوتر مش متوصل بشبكة. اتصل بالواي فاي وجرّب تاني.',
		'port-in-use': 'البورت مستخدم على الشبكة من برنامج تاني. شغّل المراجعة على بورت تاني بـ --port.', noShare: 'المشاركة ماشتغلتش. اتأكد إن السيرفر شغال.',
		design: 'التصميم', start: 'ابدأ التقييم', finish: 'وقّف التقييم', tool: 'طريقة الاختيار', tap: 'جزء', box: 'مربع', closeTool: 'إغلاق',
		hintTap: 'اضغط على أي جزء عشان تقيّمه.', hintBox: 'اسحب صباعك وارسم مربع حوالين المكان.',
		sent: 'اتحفظ، وظهر على الكمبيوتر كمان', offline: 'مش واصلين للكمبيوتر. سيب الصفحة مفتوحة وهنجرّب تاني. لو المشاركة وقفت، صوّر الكود من تاني.', expired: 'المشاركة وقفت. صوّر الكود من الكمبيوتر تاني.'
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
		inMix: 'In the mix', all: 'Every page',
		share: 'Open on phone', sharing: 'Open to phones', scan: 'Scan the code with the phone\'s camera, or open the link on it.', opening: 'Preparing the link…',
		sameNet: 'The phone has to be on the same Wi-Fi. Anyone with the link can see the prototypes and change the ratings until you stop sharing.',
		firewall: 'Does it not open? This computer\'s firewall may be blocking port', opens: 'Opens:', follow: 'Follow the computer', moved: 'The computer opened:', copyLink: 'Copy link', linkCopied: 'Link copied', noLink: 'Copying failed. Select the link and copy it.',
		stop: 'Stop sharing', closeBox: 'Close', 'no-network': 'This computer is not on a network. Connect to Wi-Fi and try again.',
		'port-in-use': 'Another program uses this port on the network. Start the review with another --port.', noShare: 'Sharing failed. Check that the server is running.',
		design: 'Design', start: 'Start rating', finish: 'Stop rating', tool: 'How to pick', tap: 'Tap', box: 'Box', closeTool: 'Close',
		hintTap: 'Tap any part to rate it.', hintBox: 'Drag a box around the area.',
		sent: 'Saved, and on the computer too', offline: 'The computer can\'t be reached. Keep this page open, it will try again. If sharing was stopped, scan the code again.', expired: 'Sharing was stopped. Scan the code on the computer again.'
	}
};
const reasons = {
	ar: { colour: 'الألوان', spacing: 'المسافات', type: 'الخط وحجمه', layout: 'الترتيب', crowded: 'زحمة', empty: 'فاضي', motion: 'الحركة', wording: 'الكلام', unclear: 'مش واضح' },
	en: { colour: 'Colours', spacing: 'Spacing', type: 'Font and size', layout: 'Layout', crowded: 'Crowded', empty: 'Empty', motion: 'Motion', wording: 'Wording', unclear: 'Unclear' }
};
const kinds = {
	page: 'الصفحة كلها', nav: 'شريط تنقّل', header: 'أعلى الصفحة', footer: 'أسفل الصفحة', main: 'المحتوى', sidebar: 'الجانب', section: 'قسم',
	card: 'كارت', button: 'زرار', link: 'لينك', heading: 'عنوان', image: 'صورة', field: 'خانة', form: 'فورم', table: 'جدول', list: 'قايمة',
	'list item': 'عنصر في قايمة', text: 'نص', dialog: 'نافذة', box: 'جزء', area: 'مساحة'
};

export let lang = 'ar';
export const setLang = (next) => (lang = next);
export const t = (key) => words[lang][key];
export const reason = (key) => reasons[lang][key];
export const kind = (key) => (lang === 'ar' ? kinds[key] : key[0].toUpperCase() + key.slice(1));
