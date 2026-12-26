---
name: prototype
description: Designs clickable HTML prototypes of a screen, a role or a whole app, in one or several design directions, and lets the user rate their parts in the browser to plan improvements or a mix. Use when the user wants a prototype, mockup, design directions or a new look to react to before anything is built, wants to review, rate, compare or mix prototypes, or pastes a "Prototype review" list.
---

# Prototype

## Overview

A prototype here is plain HTML, CSS and JavaScript that the user can click through and decide on before anyone builds it in the product. The user rates its parts in a local page, pastes one list back, and you plan from that list. Changing a look here is cheap; changing it after the product is built is not.

## When to Use

- The user wants to see and click a screen, a flow or a new look before it is built
- The look is open and the user wants several directions to compare
- The user wants to rate, compare or mix prototypes that already exist
- The user pastes a list that starts with `# Prototype review`
- Not for: building the approved design in the product (use `frontend-ui-engineering`), an idea that is still vague (use `idea-refine`), or an accessibility audit of a real page (use `accessibility-engineering`)

## The Loop

1. **Build** one prototype or several directions: read [references/build.md](references/build.md).
2. **Review:** the user rates parts in the browser and pastes the list back: read [references/review.md](references/review.md).
3. **Plan** from the list, get approval, then change the prototype or make a mix. Go back to 2 until the user picks.

Start where the request is. "Make a prototype of X" starts at 1. "I want to rate these" or a pasted `# Prototype review` list starts at 2.

This skill makes no product code changes. When the user approves a design, building it is its own task.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The list is clear, I'll just make the changes" | Ratings conflict and repeat. A plan the user approves costs a minute; undoing the wrong redesign costs a round. |
| "I'll build every screen, then show it" | A look the user rejects has to be redone on every page. Show the 2 to 4 screens that matter most first. |
| "The directions differ, they have different colours" | The user can't choose between copies. Change the layout and the hierarchy, one idea per direction. |
| "It's only a prototype, dead buttons are fine" | The user judges the flow by clicking it. A dead button hides the part they needed to decide on. |
| "The user liked it, so I'll move it into the product" | Liking a prototype approves the design, not the change. Building it is a separate task. |

## Red Flags

- Files outside the prototype's folder changed
- A prototype was edited after a list was pasted and before the plan was approved
- An original direction was overwritten to make the mix
- Two screens show different numbers for the same thing
- Sample content uses real people or customers
- The user is told it works, with no screen opened in a browser

## Verification

After building or changing a prototype:

- [ ] Every route was opened at 360px and 1440px, in each language and theme it has, with no script errors, sideways scroll or dead links
- [ ] The main flows were clicked through to their pretend result
- [ ] The reply says what was checked and what was not

After a review list:

- [ ] Every entry in the list is in the plan, or listed as unclear with a question
- [ ] The user approved the plan before any file changed
- [ ] Each changed part was looked at again at the size, language and theme it was rated at
- [ ] `git status` shows no product code changes
