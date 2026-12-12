import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EditorController } from '@visual-html/core';
import { DeckController, exportClaudeDesignDeck, importClaudeDesignDeck, type DeckSnapshot } from '@visual-html/deck';
import { BrandMark, DeckNavigator, VisualHtmlEditor, type HtmlImportAdapter, type VisualHtmlEditorHandle } from '@visual-html/react';
import { showcaseProfiles, showcaseSlidesDeck, type ProfileId } from './samples';

const profileIds = Object.keys(showcaseProfiles) as ProfileId[];

interface ControllerState {
  profileId: ProfileId;
  controller: EditorController;
  slideId?: string;
}

function downloadHtml(html: string, filename: string): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

interface EditorPageProps {
  hasUnsavedChanges: { current: (() => boolean) | null };
  demoProfile?: ProfileId;
}

export function EditorPage({ hasUnsavedChanges, demoProfile }: EditorPageProps) {
  const initialParams = useMemo(() => new URLSearchParams(window.location.hash.split('?')[1] ?? ''), []);
  const requestedProfile = demoProfile ?? initialParams.get('profile');
  const [profileId, setProfileId] = useState<ProfileId>(requestedProfile === 'email' || requestedProfile === 'slides' || requestedProfile === 'web' ? requestedProfile : 'email');
  const [showImportPrompt, setShowImportPrompt] = useState(!demoProfile && initialParams.get('import') === '1');
  const [controllerState, setControllerState] = useState<ControllerState | null>(null);
  const [deckController, setDeckController] = useState<DeckController | null>(null);
  const [deckSnapshot, setDeckSnapshot] = useState<DeckSnapshot | null>(null);
  const [isSwitching, setIsSwitching] = useState(true);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [pendingEdit, setPendingEdit] = useState<'source' | 'text' | null>(null);
  const [deckWorkspaceEpoch, setDeckWorkspaceEpoch] = useState(0);
  const controllerCacheRef = useRef(new Map<string, EditorController>());
  const editorRef = useRef<VisualHtmlEditorHandle>(null);
  const selected = showcaseProfiles[profileId];
  const activeSlideId = deckSnapshot?.activeSlideId;

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    DeckController.create({ deck: showcaseSlidesDeck }).then((controller) => {
      if (!active) return;
      setDeckController(controller);
      setDeckSnapshot(controller.getSnapshot());
      unsubscribe = controller.subscribe(() => setDeckSnapshot(controller.getSnapshot()));
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (profileId === 'slides' && (!deckController || !activeSlideId)) return;
    let active = true;
    setIsSwitching(true);

    const slide = profileId === 'slides'
      ? deckController?.getSnapshot().deck.slides.find((candidate) => candidate.id === activeSlideId)
      : undefined;
    if (profileId === 'slides' && !slide) return () => { active = false; };

    const cacheKey = profileId === 'slides' ? `slides:${slide!.id}` : `profile:${profileId}`;
    const cached = controllerCacheRef.current.get(cacheKey);
    if (cached) {
      setControllerState({ profileId, controller: cached, slideId: slide?.id });
      setIsSwitching(false);
      return () => { active = false; };
    }

    EditorController.create({ profile: selected.profile, html: slide?.html ?? selected.html }).then((controller) => {
      if (!active) return;
      controllerCacheRef.current.set(cacheKey, controller);
      setControllerState({ profileId, controller, slideId: slide?.id });
      setIsSwitching(false);
    });
    return () => { active = false; };
  }, [activeSlideId, deckController, deckWorkspaceEpoch, profileId, selected]);

  useEffect(() => {
    if (profileId !== 'slides' || controllerState?.profileId !== 'slides' || !controllerState.slideId || !deckController) return;
    const { controller, slideId } = controllerState;
    const syncSlide = () => {
      const html = controller.getSnapshot().html;
      const current = deckController.getSnapshot().deck.slides.find((slide) => slide.id === slideId);
      if (current && current.html !== html) {
        deckController.updateSlide(slideId, { html }, { recordHistory: false, description: 'Sync slide source' });
      }
    };
    syncSlide();
    return controller.subscribe(syncSlide);
  }, [controllerState, deckController, profileId]);

  useEffect(() => {
    const shouldWarn = () => {
      if (pendingEdit || deckController?.getSnapshot().dirty) return true;
      for (const [key, controller] of controllerCacheRef.current) {
        // The deck already tracks its current slides, including inactive ones.
        if (!key.startsWith('slides:') && controller.getSnapshot().dirty) return true;
      }
      return false;
    };
    const warnOnClose = (event: BeforeUnloadEvent) => {
      if (!shouldWarn()) return;
      event.preventDefault();
      event.returnValue = true;
    };
    hasUnsavedChanges.current = shouldWarn;
    window.addEventListener('beforeunload', warnOnClose);
    return () => {
      hasUnsavedChanges.current = null;
      window.removeEventListener('beforeunload', warnOnClose);
    };
  }, [deckController, hasUnsavedChanges, pendingEdit]);

  useEffect(() => {
    if (!exportMessage) return;
    const clear = () => setExportMessage(null);
    if (pendingEdit) {
      clear();
      return;
    }
    const timer = window.setTimeout(clear, 3000);
    const unsubscribe = controllerState?.controller.on('transactionCommitted', clear);
    const unsubscribeDeck = deckController?.subscribe(clear);
    return () => {
      window.clearTimeout(timer);
      unsubscribe?.();
      unsubscribeDeck?.();
    };
  }, [controllerState, deckController, exportMessage, pendingEdit]);

  const exportDocument = useCallback(() => {
    if (!controllerState) return;
    const { controller, profileId } = controllerState;
    const { html } = controller.getSnapshot();
    downloadHtml(html, `visual-html-${profileId}.html`);
    controller.createCheckpoint();
    setExportMessage(`Exported ${html.length.toLocaleString()} characters of clean source HTML.`);
  }, [controllerState]);

  const exportDeck = useCallback(async () => {
    if (!deckController) return;
    if (controllerState?.profileId === 'slides' && controllerState.slideId) {
      deckController.updateSlide(
        controllerState.slideId,
        { html: controllerState.controller.getSnapshot().html },
        { recordHistory: false, description: 'Sync slide before export' }
      );
    }
    const revision = deckController.getSnapshot().revision;
    const deck = deckController.export();
    for (const slide of deck.slides) {
      const controller = await EditorController.create({ html: slide.html, profile: showcaseProfiles.slides.profile });
      const blocking = controller.getSnapshot().issues.filter((issue) => issue.severity === 'blocking');
      if (blocking.length > 0) {
        throw new Error(`Export blocked: slide “${slide.title ?? slide.id}” has ${blocking.length} policy issue${blocking.length === 1 ? '' : 's'}. ${blocking[0].message} Open this slide to review its issues.`);
      }
    }
    if (deckController.getSnapshot().revision !== revision) {
      throw new Error('The deck changed during export. Export again to include the latest changes.');
    }
    const html = exportClaudeDesignDeck(deck);
    downloadHtml(html, 'visual-html-deck.html');
    deckController.createCheckpoint();
    for (const slide of deck.slides) {
      controllerCacheRef.current.get(`slides:${slide.id}`)?.createCheckpoint();
    }
    setExportMessage(`Exported ${deck.slides.length} slides as a standalone HTML deck.`);
  }, [controllerState, deckController]);

  const deckImportAdapter = useMemo<HtmlImportAdapter | undefined>(() => {
    if (!deckController || profileId !== 'slides') return undefined;
    return {
      prepare: ({ file, html }) => {
        const imported = importClaudeDesignDeck(html);
        const slideCount = imported.deck.slides.length;
        return {
          title: `Import ${imported.deck.title || file.name}`,
          description: `Replace the current deck with ${slideCount} slide${slideCount === 1 ? '' : 's'} from this HTML file.`,
          warnings: imported.warnings.map((warning) => warning.message),
          hasUnsavedChanges: Boolean(deckSnapshot?.dirty || controllerState?.controller.getSnapshot().dirty)
        };
      },
      apply: ({ file, html }) => {
        const imported = importClaudeDesignDeck(html);
        const result = deckController.replaceDeck(imported.deck, { description: `Import ${file.name}` });
        if (!result.ok) throw new Error(result.message);
        for (const cacheKey of controllerCacheRef.current.keys()) {
          if (cacheKey.startsWith('slides:')) controllerCacheRef.current.delete(cacheKey);
        }
        setDeckWorkspaceEpoch((current) => current + 1);
        setShowImportPrompt(false);
        setExportMessage(null);
        const slideCount = imported.deck.slides.length;
        return { message: `Imported ${slideCount} slide${slideCount === 1 ? '' : 's'} from ${file.name}.` };
      }
    };
  }, [controllerState, deckController, deckSnapshot?.dirty, profileId]);

  useEffect(() => {
    if (!showImportPrompt) return;
    return controllerState?.controller.on('transactionCommitted', () => setShowImportPrompt(false));
  }, [controllerState, showImportPrompt]);

  const changeProfile = (id: ProfileId) => {
    setExportMessage(null);
    setProfileId(id);
  };

  const profileSwitcher = (
    <div className="editor-profile-switcher" role="tablist" aria-label="Content profile">
      {profileIds.map((id, index) => {
        const option = showcaseProfiles[id];
        return (
          <button
            key={id}
            type="button"
            role="tab"
            id={`profile-tab-${id}`}
            aria-controls="profile-workspace"
            tabIndex={profileId === id ? 0 : -1}
            onKeyDown={(event) => {
              if (event.altKey || event.ctrlKey || event.metaKey) return;
              const target = event.key === 'ArrowRight' ? (index + 1) % profileIds.length
                : event.key === 'ArrowLeft' ? (index + profileIds.length - 1) % profileIds.length
                : event.key === 'Home' ? 0 : event.key === 'End' ? profileIds.length - 1 : null;
              if (target === null) return;
              event.preventDefault();
              document.getElementById(`profile-tab-${profileIds[target]}`)?.focus();
            }}
            disabled={pendingEdit === 'source'}
            aria-selected={profileId === id}
            data-testid={`profile-${id}`}
            onClick={() => changeProfile(id)}
          >
            <strong>{option.shortLabel}</strong>
          </button>
        );
      })}
    </div>
  );

  const reconcileDeckHistory = () => {
    if (!deckController) return;
    let changed = false;
    for (const slide of deckController.getSnapshot().deck.slides) {
      const key = `slides:${slide.id}`;
      const cached = controllerCacheRef.current.get(key);
      // A restored imported deck may reuse IDs with different HTML. Do not
      // let a stale cached controller overwrite the recovered deck source.
      if (cached && cached.getSnapshot().html !== slide.html) {
        controllerCacheRef.current.delete(key);
        changed = true;
      }
    }
    if (changed) setDeckWorkspaceEpoch((current) => current + 1);
  };

  const navigationRail = controllerState?.profileId === 'slides' && deckController
    ? <div inert={pendingEdit === 'source'} style={{ display: 'contents' }}>
        <DeckNavigator controller={deckController} onHistoryChange={reconcileDeckHistory} />
      </div>
    : undefined;

  return (
    <div className="editor-page" id="editor">
      <div className="editor-page__workspace">
        {exportMessage && <div className="editor-page__export" role="status">{exportMessage}</div>}
        {controllerState ? (
          <div className="editor-page__surface">
            {showImportPrompt && (
              <section className="editor-page__import-prompt" aria-label="Try your own HTML">
                <div>
                  <strong>Try your own HTML</strong>
                  <p>Choose Email for templates, Slides for &lt;deck-stage&gt; presentations, or Web for pages and fragments.</p>
                </div>
                <label>Import as
                  <select value={profileId} disabled={pendingEdit === 'source'} onChange={(event) => changeProfile(event.target.value as ProfileId)}>
                    {profileIds.map((id) => <option key={id} value={id}>{showcaseProfiles[id].shortLabel}</option>)}
                  </select>
                </label>
                <button type="button" className="vhe-button" disabled={pendingEdit === 'source' || isSwitching || controllerState.profileId !== profileId}
                  onClick={() => editorRef.current?.openImportPicker()}>Choose HTML file</button>
                <button type="button" className="editor-page__import-dismiss" aria-label="Dismiss import prompt" onClick={() => setShowImportPrompt(false)}>×</button>
              </section>
            )}
            <VisualHtmlEditor
              ref={editorRef}
              controller={controllerState.controller}
              brandHref={demoProfile ? undefined : "#"}
              onPendingEditChange={setPendingEdit}
              documentTitle={controllerState.profileId === 'slides' ? deckSnapshot?.deck.title ?? 'HTML Deck' : selected.profile.label}
              toolbarContent={profileSwitcher}
              workspacePanel={{ id: 'profile-workspace', labelledBy: `profile-tab-${controllerState.profileId}` }}
              navigationRail={navigationRail}
              workspaceDirty={controllerState.profileId === 'slides' && deckSnapshot?.dirty}
              importAdapter={controllerState.profileId === 'slides' ? deckImportAdapter : undefined}
              onExportRequest={controllerState.profileId === 'slides' ? exportDeck : exportDocument}
            />
            {isSwitching && <div className="editor-page__switching" aria-live="polite"><span /> Loading {profileId === 'slides' ? 'slide' : `${selected.shortLabel.toLowerCase()} profile`}…</div>}
          </div>
        ) : (
          <div className="editor-page__loading">
            <span className="editor-page__loading-mark"><BrandMark /></span>
            <strong>Preparing your workspace</strong>
            <small>Loading the source-first editing surface…</small>
          </div>
        )}
      </div>
    </div>
  );
}
