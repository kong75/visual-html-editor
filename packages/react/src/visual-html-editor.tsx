import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import type { SourceRange } from '@visual-html/core';
import { SourceChanges } from './workspace/source-changes.js';
import { ValidationSummary } from './workspace/validation-summary.js';
import type { VisualHtmlEditorHandle, VisualHtmlEditorProps } from './editor-types.js';
import type { ElementBehaviorResolver } from './element-behavior.js';
import { useEditorSnapshot } from './use-editor-snapshot.js';
import { useCanvasSelection } from './canvas/use-selection.js';
import { useEditorOutline } from './outline/use-outline.js';
import { useTextEditing } from './canvas/use-text-editing.js';
import { useInspectorProperties } from './inspector/use-properties.js';
import { useCanvasLayout } from './canvas/use-layout.js';
import { useCanvasRuntime } from './canvas/use-runtime.js';
import { useEditorShortcuts } from './workspace/use-shortcuts.js';
import { useEditorFiles } from './workspace/use-files.js';
import { useHtmlImport } from './import/use-html-import.js';
import { HtmlImportDialog } from './import/html-import-dialog.js';
import { EditorToolbar } from './workspace/toolbar.js';
import { EditorNavigator } from './workspace/navigator.js';
import { EditorStage } from './workspace/stage.js';
import { EditorSidebar } from './workspace/sidebar.js';

export type {
  ResolvedAsset, AssetAdapter, EditorSelectionChange, EditorTextSelection, HtmlImportInput,
  HtmlImportPreview, HtmlImportResult, HtmlImportAdapter, VisualHtmlEditorHandle, VisualHtmlEditorProps
} from './editor-types.js';

interface TransientStatus {
  id: number;
  message: string;
}

const defaultElementBehaviorResolvers: readonly ElementBehaviorResolver[] = [];

export const VisualHtmlEditor = forwardRef<VisualHtmlEditorHandle, VisualHtmlEditorProps>(function VisualHtmlEditor({
  controller,
  assetAdapter,
  className = '',
  brandHref,
  documentTitle = 'Untitled HTML',
  toolbarContent,
  workspacePanel,
  navigationRail,
  workspaceDirty = false,
  sidebarHeader,
  importAdapter,
  baseUrl,
  readOnly = false,
  elementBehaviorResolvers = defaultElementBehaviorResolvers,
  onSelectionChange,
  onTextSelectionChange,
  onPendingEditChange,
  onExport,
  onExportRequest
}: VisualHtmlEditorProps, ref): React.JSX.Element {
  const snapshot = useEditorSnapshot(controller);
  const editorSnapshot = useMemo(() => readOnly ? {
    ...snapshot,
    profile: {
      ...snapshot.profile,
      capabilities: {
        editText: false,
        editStyles: false,
        insertImages: false,
        replaceImages: false,
        dragElements: false,
        resizeElements: false,
        duplicateElements: false,
        deleteElements: false,
        importHtml: false,
        editSource: false
      }
    }
  } : snapshot, [readOnly, snapshot]);
  const htmlInputRef = useRef<HTMLInputElement>(null);
  const htmlImportButtonRef = useRef<HTMLButtonElement>(null);
  const transientStatusIdRef = useRef(0);
  const [mode, setMode] = useState<'visual' | 'source'>('visual');
  const sourceRef = useRef<HTMLTextAreaElement>(null);
  const [sourceRange, setSourceRange] = useState<SourceRange | null>(null);
  const [sourceDraft, setSourceDraft] = useState(snapshot.html);
  const [notice, setNotice] = useState<string | null>(null);
  const [transientStatus, setTransientStatus] = useState<TransientStatus | null>(null);
  const run = useCallback(async (operation: Promise<{ ok: boolean; message?: string }>) => {
    const result = await operation;
    setNotice(result.ok ? null : result.message ?? 'The operation failed.');
    return result.ok;
  }, []);

  const sourcePending = mode === 'source' && sourceDraft !== snapshot.html;
  const returnToCanvas = useCallback(() => {
    if (sourcePending) {
      setNotice('Apply or cancel your source changes before returning to the canvas.');
      return false;
    }
    setMode('visual');
    return true;
  }, [sourcePending]);

  const canvasSelection = useCanvasSelection(controller, snapshot.revision, onSelectionChange);
  const { selectedKey } = canvasSelection;
  const { iframeRef, selectNode } = canvasSelection.runtime;
  const outline = useEditorOutline({
    controller, snapshot: editorSnapshot, selectedKey, selection: canvasSelection.runtime, elementBehaviorResolvers, returnToCanvas
  });
  const { outlineNodes, elementBehaviorResolversRef } = outline;
  const textEditing = useTextEditing({
    controller, revision: snapshot.revision, mode, iframeRef, outlineNodes,
    elementBehaviorResolversRef, selectNode, setNotice, run, onTextSelectionChange
  });
  const pendingEdit = sourcePending ? 'source' : textEditing.textHistoryState.canUndo ? 'text' : null;
  const dirty = snapshot.dirty || workspaceDirty || pendingEdit !== null;
  useEffect(() => {
    onPendingEditChange?.(pendingEdit);
  }, [onPendingEditChange, pendingEdit]);

  const inspector = useInspectorProperties({
    controller, revision: snapshot.revision, selectedKey, selection: canvasSelection.runtime, setNotice, run
  });
  const { refreshPropertyDrafts } = inspector;
  const layout = useCanvasLayout({ controller, snapshot: editorSnapshot, mode, selectedKey, selection: canvasSelection.runtime, run });

  const selectedNode = useMemo(
    () => editorSnapshot.nodes.find((node) => node.key === selectedKey),
    [editorSnapshot.nodes, selectedKey]
  );
  const onImported = useCallback((message: string) => {
    setMode('visual');
    selectNode(null);
    transientStatusIdRef.current += 1;
    setTransientStatus({ id: transientStatusIdRef.current, message });
  }, [selectNode]);
  const { pendingHtmlImport, isImporting, prepareHtmlImport, confirmHtmlImport, cancelHtmlImport } = useHtmlImport({
    controller, profile: editorSnapshot.profile, dirty: snapshot.dirty, documentTitle, importAdapter, setNotice, onImported
  });

  useEffect(() => {
    setMode('visual');
    setSourceDraft(controller.getSnapshot().html);
  }, [controller]);

  useEffect(() => {
    setNotice(null);
  }, [snapshot.profile.id]);

  useEffect(() => {
    if (!readOnly) return;
    void textEditing.runtime.commitActiveRichTextEdit();
    textEditing.runtime.setRichTextSelection(null);
    if (!sourcePending) setMode('visual');
  }, [readOnly, sourcePending, textEditing.runtime]);

  useEffect(() => {
    if (!transientStatus) return;
    const timeout = window.setTimeout(() => {
      setTransientStatus((current) => current?.id === transientStatus.id ? null : current);
    }, 2800);
    return () => window.clearTimeout(timeout);
  }, [transientStatus]);

  useCanvasRuntime({
    controller, snapshot: editorSnapshot, mode, baseUrl, outlineNodes, elementBehaviorResolversRef,
    selection: canvasSelection.runtime, textEditing: textEditing.runtime, setNotice, refreshPropertyDrafts
  });
  useEditorShortcuts({
    controller, mode, pendingHtmlImport, iframeRef, selectedKey,
    capabilities: editorSnapshot.profile.capabilities, run, runHistory: textEditing.runtime.runHistory
  });

  const commitPendingEdits = useCallback(async () => {
    if (mode === 'source' && sourceDraft !== controller.getSnapshot().html) {
      throw new Error('Apply or cancel the source changes before saving.');
    }
    const committed = await textEditing.runtime.commitActiveRichTextEdit();
    if (!committed) throw new Error('Fix the active text edit before saving.');
  }, [controller, mode, sourceDraft, textEditing.runtime]);

  const { imageInputRef, handleImage, exportHtml } = useEditorFiles({
    controller, snapshot: editorSnapshot, selectedKey, selectedNode, assetAdapter, onExport, onExportRequest, setNotice, run,
    beforeExport: commitPendingEdits
  });

  useEffect(() => {
    const textarea = sourceRef.current;
    if (!textarea || !sourceRange) return;
    // Textarea selection uses LF offsets, even for CRLF source documents.
    const offset = (index: number) => sourceDraft.slice(0, index).replaceAll('\r\n', '\n').length;
    textarea.focus();
    textarea.setSelectionRange(offset(sourceRange.start), offset(sourceRange.end));
    setSourceRange(null);
  }, [sourceDraft, sourceRange]);

  const openSource = useCallback(async (range?: SourceRange) => {
    try {
      await commitPendingEdits();
      const current = controller.getSnapshot();
      setSourceRange(range && current.revision === snapshot.revision ? { ...range } : null);
      setSourceDraft(current.html);
      setNotice(null);
      setMode('source');
      selectNode(null);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to open the HTML source.');
    }
  }, [commitPendingEdits, controller, selectNode, snapshot.revision]);

  const applySource = useCallback(async () => {
    if (readOnly) return;
    const success = await run(controller.dispatch({ type: 'applySource', source: sourceDraft }));
    if (success) setMode('visual');
  }, [controller, readOnly, run, sourceDraft]);

  useImperativeHandle(ref, () => ({
    async flush() {
      await commitPendingEdits();
      return controller.export();
    },
    openImportPicker() {
      if (sourcePending) {
        setNotice('Apply or cancel your source changes before importing HTML.');
        return;
      }
      if (readOnly || !editorSnapshot.profile.capabilities.importHtml) {
        setNotice(readOnly ? 'Turn off read-only mode to import HTML.' : 'HTML import is unavailable for this profile.');
        return;
      }
      htmlInputRef.current?.click();
    },
    getTextSelection() {
      return textEditing.runtime.richTextSelectionRef.current;
    },
    toggleSelectedTextMark(mark, selection) {
      if (readOnly) {
        setNotice('Turn off read-only mode to format text.');
        return Promise.resolve(false);
      }
      return textEditing.runtime.toggleInlineMark(mark, selection);
    },
    setSelectedTextStyles(styles, selection) {
      if (readOnly) {
        setNotice('Turn off read-only mode to format text.');
        return Promise.resolve(false);
      }
      return textEditing.runtime.setInlineStyles(styles, selection);
    }
  }), [commitPendingEdits, controller, editorSnapshot.profile.capabilities.importHtml, readOnly, sourcePending, textEditing.runtime]);

  const comparison = sourcePending ? snapshot.html : controller.getSourceBaseline();
  const currentHtml = sourcePending ? sourceDraft : snapshot.html;
  const panelProps = workspacePanel
    ? { id: workspacePanel.id, role: 'tabpanel', 'aria-labelledby': workspacePanel.labelledBy }
    : {};

  return (
    <div className={`vhe-root ${className}`} data-testid="visual-html-editor" data-read-only={readOnly || undefined}>
      <EditorToolbar brandHref={brandHref} documentTitle={documentTitle} toolbarContent={toolbarContent}
        profile={editorSnapshot.profile} aspect={layout.aspect} setAspectId={layout.setAspectId}
        htmlImportButtonRef={htmlImportButtonRef} htmlInputRef={htmlInputRef} imageInputRef={imageInputRef}
        exportHtml={exportHtml} importAdapter={importAdapter} prepareHtmlImport={prepareHtmlImport} handleImage={handleImage}
        mode={mode} sourcePending={sourcePending} canUndo={!readOnly && mode === 'visual' && (snapshot.canUndo || textEditing.textHistoryState.canUndo)}
        canRedo={!readOnly && mode === 'visual' && (snapshot.canRedo || textEditing.textHistoryState.canRedo)} openSource={() => void openSource()} returnToCanvas={returnToCanvas}
        runHistory={textEditing.runtime.runHistory} preserveActiveTextEdit={(event) => { if (textEditing.runtime.activeRichTextEditRef.current) event.preventDefault(); }}
        onImage={() => imageInputRef.current?.click()} />

      {notice && <div className="vhe-notice" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice(null)}>Dismiss</button></div>}

      {transientStatus && (
        <div className="vhe-toast" role="status" aria-live="polite">
          <span className="vhe-toast__icon" aria-hidden="true"><Check size={13} strokeWidth={2.2} /></span>
          <span>{transientStatus.message}</span>
        </div>
      )}

      {pendingHtmlImport && (
        <HtmlImportDialog pendingHtmlImport={pendingHtmlImport} isImporting={isImporting}
          restoreFocusRef={htmlImportButtonRef} onDismiss={cancelHtmlImport} onConfirm={confirmHtmlImport} />
      )}

      <div className={`vhe-layout${navigationRail ? ' vhe-layout--with-navigation' : ''}`}
        {...panelProps}>
        <EditorNavigator navigationRail={navigationRail} selectedKey={selectedKey} outline={outline} elementBehaviorResolvers={elementBehaviorResolvers} />
        <EditorStage documentTitle={documentTitle} mode={mode} readOnly={readOnly} sourcePending={sourcePending}
          cancelSource={() => { setNotice(null); setMode('visual'); }} profile={editorSnapshot.profile}
          selectedNode={selectedNode} selection={canvasSelection} textEditing={textEditing} layout={layout}
          sourceRef={sourceRef} sourceDraft={sourceDraft} setSourceDraft={setSourceDraft} applySource={applySource} />

        <EditorSidebar snapshot={editorSnapshot} selectedNode={selectedNode}
          outline={outline} inspector={inspector}
          elementBehaviorResolvers={elementBehaviorResolvers} sidebarHeader={sidebarHeader}
          onImage={() => imageInputRef.current?.click()} readOnly={readOnly} />
      </div>
      <footer className="vhe-status">
        <span className="vhe-status__save" data-dirty={dirty}><i />{sourcePending ? 'Unapplied source changes' : dirty ? 'Unsaved changes' : 'Saved checkpoint'}</span>
        {editorSnapshot.profile.capabilities.editSource && currentHtml !== comparison
          ? <SourceChanges key={controller.id} before={comparison} after={currentHtml} draft={sourcePending} />
          : <span className="vhe-status__hint">{readOnly ? 'Read-only preview' : 'Your canvas. Your source. Your control.'}</span>}
        <ValidationSummary issues={snapshot.issues} sourcePending={sourcePending}
          showSource={editorSnapshot.profile.capabilities.editSource ? openSource : undefined} />
      </footer>
    </div>
  );
});
