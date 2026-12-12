import React from 'react';
import type { AspectRatioOption, EditorProfile, ParsedNode } from '@visual-html/core';
import { Code2 } from 'lucide-react';
import type { CanvasRef, CanvasSelectionRuntime, OverlayRect, TextEditingRuntime } from '../canvas/runtime-types.js';
import type { RichTextSelectionState } from '../canvas/selection.js';
import { SelectionFormatting } from './selection-toolbar.js';

interface EditorStageProps {
  documentTitle: string;
  mode: 'visual' | 'source';
  cancelSource: () => void;
  readOnly: boolean;
  sourcePending: boolean;
  profile: EditorProfile;
  selectedNode: ParsedNode | undefined;
  selection: {
    overlay: OverlayRect | null;
    runtime: Pick<CanvasSelectionRuntime, 'iframeRef' | 'overlayRef' | 'resizeHandleRef'>;
  };
  textEditing: {
    richTextSelection: RichTextSelectionState | null;
    runtime: Pick<TextEditingRuntime, 'toggleInlineMark' | 'setInlineStyles'>;
  };
  layout: {
    aspect: AspectRatioOption;
    canvasScale: number;
    stageViewportRef: CanvasRef<HTMLDivElement>;
    startResize: React.PointerEventHandler<HTMLButtonElement>;
  };
  sourceRef: React.RefObject<HTMLTextAreaElement | null>;
  sourceDraft: string;
  setSourceDraft: (source: string) => void;
  applySource: () => Promise<void>;
}

export function EditorStage({ documentTitle, mode, cancelSource, readOnly, sourcePending, profile, selectedNode, selection, textEditing, layout, sourceRef, sourceDraft, setSourceDraft, applySource }: EditorStageProps) {
  const { overlay, runtime: { iframeRef, overlayRef, resizeHandleRef } } = selection;
  const { richTextSelection, runtime: { toggleInlineMark, setInlineStyles } } = textEditing;
  const { aspect, canvasScale, stageViewportRef, startResize } = layout;
  return (
    <main className={`vhe-stage${mode === 'source' ? ' vhe-stage--source' : ''}`}>
      <div className="vhe-canvas-bar">
        <div className="vhe-canvas-bar__document"><Code2 size={14} aria-hidden="true" /><span>{documentTitle}</span><span className="vhe-canvas-bar__divider">/</span><strong>{mode === 'visual' ? 'Canvas' : 'Source'}</strong></div>
        <div className="vhe-canvas-bar__info"><span>{aspect.width} × {aspect.height}</span>{mode === 'visual' && <span className="vhe-canvas-bar__scale">{Math.round(canvasScale * 100)}%</span>}</div>
      </div>
      {mode === 'visual' ? (
        <div ref={stageViewportRef} className="vhe-stage__viewport">
          <div className="vhe-frame-sizer" style={{ width: aspect.width * canvasScale, height: aspect.height * canvasScale }}>
            <div className="vhe-frame-shell" style={{ width: aspect.width, height: aspect.height, transform: `scale(${canvasScale})` }}>
              <iframe ref={iframeRef} title="Visual HTML canvas" className="vhe-frame" sandbox="allow-same-origin allow-scripts" />
              {selectedNode && overlay && (
                <div
                  ref={overlayRef}
                  className="vhe-selection"
                  style={{
                    transform: `translate3d(${overlay.left}px, ${overlay.top}px, 0)`,
                    width: overlay.width,
                    height: overlay.height,
                    '--vhe-overlay-stroke': `${1.5 / canvasScale}px`,
                    '--vhe-overlay-halo': `${2.5 / canvasScale}px`
                  } as React.CSSProperties}
                />
              )}
              {selectedNode && overlay && profile.capabilities.resizeElements && (
                <button
                  ref={resizeHandleRef}
                  type="button"
                  className="vhe-selection__resize"
                  style={{
                    transform: `translate3d(${overlay.left + overlay.width}px, ${overlay.top + overlay.height}px, 0) translate(-50%, -50%)`,
                    '--vhe-overlay-handle-size': `${10 / canvasScale}px`,
                    '--vhe-overlay-handle-stroke': `${2 / canvasScale}px`
                  } as React.CSSProperties}
                  onPointerDown={startResize}
                  aria-label="Resize element"
                />
              )}
            </div>
          </div>
        </div>
      ) : (
        <section className="vhe-source">
          <div className="vhe-source__header">
            <div><strong>HTML source</strong><p>{readOnly ? 'Your draft is paused in read-only mode.' : sourcePending ? 'Apply to keep these changes or cancel to discard them.' : 'Source changes are applied as one revision.'}</p></div>
            <div><button type="button" className="vhe-button" onClick={cancelSource}>Cancel</button><button type="button" className="vhe-button vhe-button--primary" disabled={readOnly} onClick={applySource}>Apply</button></div>
          </div>
          <textarea ref={sourceRef} readOnly={readOnly} aria-label="HTML source" value={sourceDraft} onChange={(event) => setSourceDraft(event.target.value)} spellCheck={false} />
        </section>
      )}
      {mode === 'visual' && richTextSelection && profile.capabilities.editText && (
        <SelectionFormatting
          profile={profile}
          selection={richTextSelection}
          iframeRef={iframeRef}
          toggleInlineMark={toggleInlineMark}
          setInlineStyles={setInlineStyles}
        />
      )}
    </main>
  );
}
