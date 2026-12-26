# Build a prototype

`<skill-dir>` below is the directory that holds this skill's `SKILL.md` (for example `.agents/skills/prototype` or `.claude/skills/prototype`). Prototypes go in `design/prototypes/`, unless the project already keeps them somewhere else.

## 1. Agree on the brief

Find out what you can from the repo first: the project's product notes, glossary and design tokens, the related issues, earlier prototypes, and the product's current screens. Then ask only what is left, in one round:

- **Who and which screens?** Roles, and the few screens that decide the look.
- **One design or several directions?** Several when the look is open, one when the look is settled and the question is how the screens work.
- **What do they like, and what did they turn down?** Names or screenshots of apps, and earlier prototypes.
- **Which languages?** Only when the project doesn't already answer it.

Write the answers in `design/prototypes/<name>/BRIEF.md`: the goal, what the users want, likes and rejects, rules, the list of screens with what each must do, and choices that wait for the owner. Every later screen follows this file.

Each direction needs **one idea you can say in a sentence** ("every screen is a desk with paper on it"), and has to differ from the others in layout and hierarchy, not only in colours. Show the user the ideas in words before building them.

## 2. Build in steps

Copy the starter, which already has the routes, language, theme and prototype bar:

```sh
mkdir -p design/prototypes
cp -r <skill-dir>/starter design/prototypes/<name>
# several directions: one folder each, design/prototypes/<set>/a-<idea>, b-<idea>, ...
```

Then set the prototype's own `<title>` in `index.html` and its own `KEY` in `js/state.js`. The review serves every prototype from one address, so two with the same key would share their saved state.

The starter opens in Arabic, right to left, with English one click away. That is only its default:

- **Another first language:** change `lang` in `seed` (`js/state.js`), and `lang` and `dir` in `index.html`.
- **Other languages:** `t()` in `js/state.js` picks the words, and `js/app.js` sets `dir` and draws the language button. Change those, then the words in the screens.
- **One language:** also remove the language button from `js/app.js`.

1. **Look check:** build the 2 to 4 screens that matter most, finished to a high standard. Let the user look, or run a review, before you go on. A wrong look is cheap to change here and expensive after 60 pages.
2. **The rest,** in groups by role or topic, reusing the parts from step 1.
3. **`HANDOFF.md`:** how to start it, what is built and in which file, what is decided, what is open, what was tested, and known limits.

For visual craft, use a design skill if one is installed.

## Rules

**Real, not a picture**

- Real-looking sample content from one shared story: the same people, date and numbers on every screen. Keep it in data files; a screen never invents a number that a data file already answers. Several directions share one data folder.
- Invented names only. Never real users, customers or organisations.
- No dead buttons. Pay, send and submit have a working pretend result. A page that is not built yet says so.
- An action that matters to another role shows up on that role's screens.
- Empty, late, wrong and overdue states appear in the sample, not only the happy path.

**Design**

- Each screen opens on what the person needs now, with one main action. Short work is finished in place, without another page. Undo instead of "are you sure".
- Phone first at 360px: its own layout, touch targets of at least 44px, fields of at least 16px text, no sideways scroll. Then a real desktop layout from 1024px that fills the window.
- Every language the product has is equal. Use only logical CSS properties, so right-to-left and left-to-right both work, and mirror directional icons. The words come from the project's glossary when it has one.
- Light and dark. Text contrast at least 4.5:1, control edges at least 3:1. Respect `prefers-reduced-motion`.
- Screens that must match the product use its look: copy its design tokens into the prototype. A part of the product that is meant to look different may have its own.
- Avoid what reads as machine-made: the patterns under "Avoid the AI Aesthetic" in the `frontend-ui-engineering` skill, and glass everywhere, emoji as icons, rows of number cards, small labels above headings, a coloured bar on one side of a card, "Welcome back!".

**Files**

- Plain HTML, CSS and JS modules. No framework, no build step, no script from a CDN unless the user agrees to one.
- A link for every screen: `#/<role>/<screen>`, the first one included. The review ties each rating to its address. Directions of one set use the same addresses, so the same screen can be compared.
- Every part has a meaningful class, and the menu, top bar and content use `nav`, `header` and `main`. The review names parts by these.
- The theme is `data-theme` on `<html>`, next to `lang` and `dir`.
- The prototype bar (role, language, theme, all screens) looks separate from the product.
- Split files before they get hard to read, and follow the project's own file-size limit and formatter if it has them.

## 3. Check before you show it

ES modules don't load from `file://`, so serve the folder with the review command in [review.md](review.md) and open the prototype at `/p/<folder>/`. Open every route in a browser at 360px in every language and at 1440px, light and dark. Look for script errors, sideways scroll, empty pages and dead links, and click through the main flows. Look at the screenshots yourself. Run the project's own lint command if it covers the folder. Then say what you checked and what you did not, such as a real phone or Safari.

If the project has a review launcher, add the folder to it. Then offer the review.

## 4. Make a mix

When the user picks parts of several directions, choose one as the base and make a **new** folder. Leave the originals as they are, so the user can compare. Redraw each borrowed part in the base's colours, type and spacing. Write in its `README.md` which part came from where.
