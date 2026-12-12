# `@visual-html/react`

Default React workspace for Visual HTML.

```bash
npm install @visual-html/react@next @visual-html/core@next
```

Use the `next` tag for the public alpha. Node.js 20.19.0 or newer is required. The package ships ESM and TypeScript declarations.

```tsx
import { emailProfile } from '@visual-html/core';
import { HtmlEditor } from '@visual-html/react';
import '@visual-html/react/styles.css';

<HtmlEditor
  value={html}
  profile={emailProfile}
  onChange={({ html: nextHtml }) => setHtml(nextHtml)}
/>
```

Use `VisualHtmlEditor` when the host owns an `EditorController` directly. Use `HtmlEditor` or `useHtmlEditor` for a managed React lifecycle.

Use `onPendingEditChange` alongside the document dirty state when guarding navigation. It reports `'text'`, `'source'` or `null`. Apply or cancel a pending source draft before replacing its controller.

Keep an `HtmlEditorHandle` ref and call `flush()` before saving, navigation, or close. It commits active inline typing and waits for asynchronous `onChange` callbacks. Pass `baseUrl` to resolve relative preview assets without changing exported source. Toggle `readOnly` to keep preview, selection, and outline available while disabling editing.

The package includes the visual canvas, component selector, contextual inspector, mixed-text wording and selected-range formatting, reviewed HTML import, source mode, image adapter support, transaction-level callbacks, and optional `DeckNavigator`.

When `profile.capabilities.importHtml` is enabled, the default import flow accepts `.html` and `.htm` files up to 5 MB, previews policy issues, confirms destructive replacement, and records the replacement as one undoable transaction. Supply an `HtmlImportAdapter` when the host needs to parse and apply a specialized format such as a multi-slide deck.

Type, delete, and paste plain text normally inside paragraphs and headings that contain mixed inline styles. Selecting text opens a compact toolbar beside the range for emphasis, font, size, and color. Additional weight, line-height, and tracking controls are available under **More**; block alignment remains in the element inspector.

Hosts can observe the live range and build custom formatting UI with `onTextSelectionChange`. The editor handle applies formatting to that range and restores the browser selection after each source transaction:

```tsx
<HtmlEditor
  ref={editorRef}
  value={html}
  profile={webProfile}
  onTextSelectionChange={(selection) => {
    if (selection) selectionRef.current = selection;
  }}
/>

await editorRef.current?.toggleSelectedTextMark('strong', selectionRef.current);
await editorRef.current?.setSelectedTextStyles(
  { color: '#7c3aed', 'font-size': '24px' },
  selectionRef.current
);
const selection = editorRef.current?.getTextSelection();
```

Host applications can inject product-specific controls into the top row with `toolbarContent` and contextual inspector content with `sidebarHeader`. For a custom tablist, set `workspacePanel={{ id: 'editing-panel', labelledBy: activeTabId }}` and point each tab’s `aria-controls` at `editing-panel`. The workspace becomes a tab panel named by the active tab.

Import `BrandMark` from `@visual-html/react` to reuse the decorative Visual HTML mark in a host shell. It accepts an optional `className`, inherits `currentColor`, and is hidden from assistive technology; give its containing link or button an accessible name when needed.

Use `elementBehaviorResolvers` to override semantic labels and whether a source element edits itself or delegates to a parent rich-text region. Native links and buttons are atomic by default; formatting wrappers such as `<strong>` and `<span>` delegate to their nearest rich-text region.

React and React DOM are peer dependencies. Create the document controller with `@visual-html/core` and keep it stable for the lifetime of the editing session.

When the profile allows source editing, **Review changes** shows HTML edits since load, import or checkpoint. While editing a draft it compares with the last applied HTML. The preview is read-only and limits large comparisons. Opening it never saves or applies edits.

## Compatibility and guides

React and React DOM support `^18.2.0 || ^19.0.0`; keep their versions aligned. Import `@visual-html/react/styles.css` in the host application.

See the [integration lifecycle](https://github.com/kong75/visual-html-editor/blob/main/docs/integration-lifecycle.md), [HTML compatibility matrix](https://github.com/kong75/visual-html-editor/blob/main/docs/html-compatibility.md), and [release notes](https://github.com/kong75/visual-html-editor/blob/main/CHANGELOG.md).
