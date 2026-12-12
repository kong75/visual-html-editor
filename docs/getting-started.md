# Getting started

Visual HTML adds visual editing to existing HTML. Start by editing a sample, then connect your own HTML and persistence workflow.

## Run the editor

[Try your HTML in the showcase](https://kong75.github.io/visual-html-editor/#/editor?import=1&profile=web) or [start with an example](https://kong75.github.io/visual-html-editor/#/editor). Choose Email for templates, Slides for supported `<deck-stage>` presentations, or Web for pages and fragments. Review [import issues](./importing.md) before replacing the example.

You can also [open the walkthrough](https://kong75.github.io/visual-html-editor/#playground), choose a format and select **Try live editor** to edit a sample on the same page.

Change some text and click outside it. **Review changes** in the footer shows the changed source lines since the last load, import or checkpoint. In **Source**, it compares an unapplied draft with the current HTML. For very large changes, review the full text in **Source**. Use the text area's own Undo shortcut while editing source. Apply or cancel changes before returning to the canvas, where Undo works on whole document revisions. **Export HTML** starts a download. Keep the file before leaving the showcase because the session lives in memory.

To edit a local file in place, use Node.js 20.19.0 or newer and run the [CLI](../packages/editor/README.md) from the file's directory.

```bash
npx @visual-html/editor@next ./document.html
```

The CLI resolves local assets relative to the file. Choose **Save file** to write changes to disk.

## Try the packaged React integration

In an existing React app with matching React and React DOM versions (`^18.2.0` or `^19.0.0`), install the public alpha from npm. Use Node.js 20.19.0 or newer.

```bash
npm install @visual-html/react@next @visual-html/core@next
```

Copy the [controlled workspace](#controlled-react-workspace) below, including the stylesheet import. Render it with `<Editor initialSource="<h1>Hello</h1>" />`. Edit the heading and click outside it to commit. The callback updates React state. Connect it to your storage to keep changes across reloads.

The `next` tag tracks the latest prerelease. The hosted showcase follows the main branch and may include [unreleased changes](../CHANGELOG.md#unreleased). To work on the repository, follow [development setup](../CONTRIBUTING.md#development-setup). Contributors can use `pnpm test:consumers` to verify local tarballs against the [React/Vite example](../tests/consumers/react-vite).

## Choose an integration level

Visual HTML has three layers:

1. `@visual-html/core` for source-backed commands, validation, history, and export.
2. `@visual-html/react` for the default visual workspace.
3. `@visual-html/deck` when one product document contains multiple HTML slides.

Use only the layers your product needs.

## Controlled React workspace

For most integrations, use the managed wrapper:

```tsx
import { useState } from 'react';
import { webProfile } from '@visual-html/core';
import { HtmlEditor } from '@visual-html/react';
import '@visual-html/react/styles.css';

export function Editor({ initialSource }: { initialSource: string }) {
  const [source, setSource] = useState(initialSource);
  return (
    <HtmlEditor
      value={source}
      profile={webProfile}
      documentTitle="Homepage"
      onChange={({ html }) => setSource(html)}
    />
  );
}
```

See [Controlled React integration](./controlled-react.md) for external-update policies, callbacks, checkpoints, and selection.

## Controller-owned React workspace

```tsx
import { useEffect, useState } from 'react';
import { EditorController, webProfile } from '@visual-html/core';
import { VisualHtmlEditor } from '@visual-html/react';
import '@visual-html/react/styles.css';

export function Editor({ source }: { source: string }) {
  const [controller, setController] = useState<EditorController>();

  useEffect(() => {
    let active = true;
    void EditorController.create({ html: source, profile: webProfile }).then((next) => {
      if (active) setController(next);
    });
    return () => { active = false; };
  }, [source]);

  if (!controller) return <p>Loading editor…</p>;

  return (
    <VisualHtmlEditor
      controller={controller}
      documentTitle="Homepage"
      onExport={(html) => saveHtml(html)}
    />
  );
}
```

Keep the controller stable while editing. Replacing it creates a new document session.

## Persistence with a controller

The editor does not own persistence. Subscribe to revisions or export on an explicit save action:

```ts
const unsubscribe = controller.subscribe(() => {
  const snapshot = controller.getSnapshot();
  updateDirtyIndicator(snapshot.dirty);
});

const { html, issues } = await controller.export();
```

Call `controller.createCheckpoint()` after the host successfully saves.

`export()` returns source and validation issues; it does not reject invalid HTML on its own. Check for `severity === 'blocking'` before publishing. The default React export button performs that check. See [headless export](./headless-core.md#export-and-publishing) for an example.

## Assets

Provide an asset adapter when images must be uploaded instead of embedded:

```ts
const assetAdapter = {
  async upload(file: File) {
    const response = await uploadToYourService(file);
    return { url: response.publicUrl, alt: file.name };
  }
};
```

The host owns credentials, file limits, persistence, and public URL policy.

## Next steps

- [Custom profiles](./custom-profiles.md)
- [Controlled React integration](./controlled-react.md)
- [Email integration](./email-integration.md)
- [Headless core](./headless-core.md)
- [Security](./security.md)
