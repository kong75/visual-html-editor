# `@visual-html/core`

Framework-neutral source engine for Visual HTML.

```bash
npm install @visual-html/core@next
```

Use the `next` tag for the public alpha. Node.js 20.19.0 or newer is required. The package ships ESM and TypeScript declarations.

```ts
import { EditorController, emailProfile, extendEditorProfile } from '@visual-html/core';

const profile = extendEditorProfile(emailProfile, {
  id: 'my-email',
  capabilities: { editSource: false }
});

const controller = await EditorController.create({ html, profile });
controller.on('transactionCommitted', ({ description, revision }) => {
  console.log(description, revision);
});
await controller.dispatch({ type: 'setText', nodeKey, text: 'Updated' });
await controller.dispatch({ type: 'setRichText', nodeKey, html: 'Hello <em>updated</em> text' });
await controller.dispatch({
  type: 'toggleInlineMark',
  nodeKey,
  range: { start: 0, end: 7 },
  mark: 'strong'
});
const result = await controller.export();
```

The package provides profiles, parsed source nodes, policy validation, typed commands and events, source-preserving rich-text wording, inline marks, and selected-range typography, explicit external-source replacement policies, minimal source patches, history, runtime projection, and clean export. It has no React dependency.

The repository includes detailed custom-profile and headless-integration guides.

Use `controller.getSourceBaseline()` to compare current HTML with the source at load, import or the last checkpoint. Import can start a new comparison while keeping the document dirty. Only call `createCheckpoint()` when the host has saved the document.

## Compatibility and guides

See the [integration guides](https://github.com/kong75/visual-html-editor/tree/main/docs), [compatibility policy](https://github.com/kong75/visual-html-editor/blob/main/docs/compatibility.md), and [release notes](https://github.com/kong75/visual-html-editor/blob/main/CHANGELOG.md).
