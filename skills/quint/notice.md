# Origin and changes

Copied from [quint-co/quint](https://github.com/quint-co/quint) at commit `2cc1e378af2d6099e952de647182488c54e7d4be`, folder `skills/quint`, under the Apache License 2.0 ([LICENSE](LICENSE)). Audited before copying.

Changes made here:

- `SKILL.md` rewritten to this repository's format, with rules that override the guides.
- `examples/README.md` renamed to `examples/index.md`.
- The upstream installer script and installer README were not copied.
- Fixed wording: simulation violation output, and the "exhaustive" heading of `quint verify`.
- Install command pinned; an approval step added before verification probes.
- Comment paths to the examples index fixed in `examples/ewd426.qnt` and `examples/tendermint/tendermint.qnt`.

Known upstream issues left as they are: `lean-proofs.md` mentions test files that are not included, and a few syntax notes in the language guides disagree with each other. Trust `quint typecheck` over the prose.

To update, compare the new upstream folder with the commit above and re-audit the difference.
