# `@visual-html/deck`

Framework-neutral ordered HTML slide documents for Visual HTML.

```bash
npm install @visual-html/deck@next
```

Use the `next` tag for the public alpha. Node.js 20.19.0 or newer is required. The package ships ESM and TypeScript declarations.

The package provides `DeckController`, canonical JSON serialization, blank-slide creation, and optional Claude Design import/export helpers.

```ts
import { DeckController, serializeDeck } from '@visual-html/deck';

const controller = await DeckController.create({ deck });
controller.addSlide();
controller.replaceDeck(importedDeck, { description: 'Import deck' });
const json = serializeDeck(controller.export());
```

Each slide remains a complete HTML document and can be edited by its own `@visual-html/core` controller.

## Compatibility and guides

See the [integration guides](https://github.com/kong75/visual-html-editor/tree/main/docs), [compatibility policy](https://github.com/kong75/visual-html-editor/blob/main/docs/compatibility.md), and [release notes](https://github.com/kong75/visual-html-editor/blob/main/CHANGELOG.md).
