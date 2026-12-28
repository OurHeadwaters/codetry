import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, Router as WouterRouter, useLocation } from 'wouter';
import { BookOpen, Code, Feather, HardDrive, Settings, ShieldCheck, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { repository, type WorkspaceData } from './lib/repository';
import { buildBackupPreview, validateBackup, validateBackupSize } from './lib/import-validation';
import ContentStudio from './pages/content-studio';
import { contentRepository, estimateBrowserStorage, localSaveErrorMessage, subscribeToSongChanges, type BrowserStorageEstimate, type SongProject } from './lib/content-repository';
import { clearFailedMediaUploads } from './lib/failed-media-uploads';
import { createBackupArchive, planBackupSelection, readBackupArchive, type BackupScopeMode } from './lib/backup-archive';
import BackupExport, { type PreparedBackup } from './components/backup-export';
import OfflineReadiness from './components/offline-readiness';

type DialogState = { title: string; description?: string; content: ReactNode; onClose: () => void } | null;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

const navItems = [
  { href: '/', label: 'Mixer', testId: 'link-nav-mixer', icon: Feather },
  { href: '/settings', label: 'Settings', testId: 'link-nav-settings', icon: Settings },
];

const freshData = (): WorkspaceData => ({ references: [], books: [], socials: [], preservedImports: [] });

function formatStorageBytes(bytes: number) {
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(value)} ${units[unit]}`;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let size = bytes / 1024;
  let unit = units[0];
  for (let index = 1; size >= 1024 && index < units.length; index++) {
    size /= 1024;
    unit = units[index];
  }
  return `${size.toFixed(1)} ${unit}`;
}

function WorkspaceApp() {
  const [location] = useLocation();
  const [data, setData] = useState<WorkspaceData>(freshData);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState('');
  const [dialog, setDialog] = useState<DialogState>(null);
  const [storageEstimate, setStorageEstimate] = useState<
    { status: 'loading' } | { status: 'available'; estimate: BrowserStorageEstimate } | { status: 'unavailable' }
  >({ status: 'loading' });
  const [settingsSongs, setSettingsSongs] = useState<SongProject[]>([]);
  const [settingsSongsLoading, setSettingsSongsLoading] = useState(false);
  const [backupExporting, setBackupExporting] = useState(false);
  const backupExportLock = useRef(false);
  const [backupExportStatus, setBackupExportStatus] = useState('');
  const [preparedBackup, setPreparedBackup] = useState<PreparedBackup | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (preparedBackup) URL.revokeObjectURL(preparedBackup.url);
  }, [preparedBackup]);

  const refresh = useCallback(async () => {
    try {
      const next = await repository.load();
      setData(next);
      setLoadError('');
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Local workspace could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshSettingsSongs = useCallback(async () => {
    setSettingsSongsLoading(true);
    try {
      const content = await contentRepository.load();
      setSettingsSongs(content.songs);
    } catch {
      setSettingsSongs([]);
    } finally {
      setSettingsSongsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (location !== '/settings') return;
    let active = true;
    setStorageEstimate({ status: 'loading' });
    void estimateBrowserStorage().then(estimate => {
      if (active) setStorageEstimate(estimate ? { status: 'available', estimate } : { status: 'unavailable' });
    });
    void refreshSettingsSongs();
    const unsubscribe = subscribeToSongChanges(() => {
      void refreshSettingsSongs();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [location, refreshSettingsSongs]);

  useEffect(() => {
    if (toast) {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(''), 2800);
    }
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [toast]);

  const notify = (message: string) => setToast(message);

  const downloadBackup = async (
    options: { mode: BackupScopeMode; selectedSongIds: Set<string>; includeReferencedOriginals: boolean } = {
      mode: 'full',
      selectedSongIds: new Set(),
      includeReferencedOriginals: false,
    },
  ) => {
    if (backupExportLock.current) return;
    backupExportLock.current = true;
    setBackupExporting(true);
    setBackupExportStatus('Reading your local library…');
    setPreparedBackup(null);
    try {
      const workspace = await repository.load();
      const [content, mixerDraft] = await Promise.all([contentRepository.load(), contentRepository.loadMixerDraft()]);
      const plan = planBackupSelection(content.songs, options.mode, options.selectedSongIds, options.includeReferencedOriginals);
      const blob = await createBackupArchive(
        workspace,
        plan.includedSongs,
        mixerDraft ?? undefined,
        setBackupExportStatus,
        content.kittEntries,
        plan.mediaSelection ? { mediaSelection: plan.mediaSelection } : undefined,
      );
      const url = URL.createObjectURL(blob);
      const dateStamp = new Date().toISOString().slice(0, 10);
      // Keep the established `aquifer-*` archive filenames for backup format compatibility.
      const filename = options.mode === 'selected-media'
        ? `aquifer-selected-media-backup-${dateStamp}.zip`
        : `aquifer-backup-${dateStamp}.zip`;
      setPreparedBackup({ url, filename, mode: options.mode });
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      if (options.mode === 'selected-media') {
        setBackupExportStatus(`Selected-media backup ready (${plan.includedSongs.length} of ${content.songs.length} tracks; ${plan.excludedSongs.length} excluded) · ${formatStorageBytes(blob.size)}. If the download did not start, use “Save selected-media backup” below.`);
        notify('Selected-media backup ready');
      } else {
        setBackupExportStatus(`Backup ready · ${formatStorageBytes(blob.size)}. If the download did not start, use “Save backup archive” below.`);
        notify('Backup archive ready');
      }
    } catch (error) {
      setBackupExportStatus(error instanceof Error ? error.message : 'Could not create a backup archive.');
    } finally {
      backupExportLock.current = false;
      setBackupExporting(false);
    }
  };

  const headerLabel = location.startsWith('/settings') ? 'Settings' : 'Mixer';

  const settingsPage = (
    <>
      <p className="eyebrow">Your workspace, your rules</p>
      <div className="page-head">
        <div>
          <h1>Keep it yours.</h1>
          <p className="page-intro">CODETRY is local-first by design. Move your music in or out as a portable file, and know exactly where it lives.</p>
        </div>
      </div>
      <div className="settings-grid">
        <section className="panel settings-card">
          <h2>Bring in a backup</h2>
          <p>
            Preview a CODETRY ZIP archive or an older JSON backup before restoring. Media integrity, filenames, and track records are checked before you confirm. Existing tracks are retained; conflicting IDs block the restore.
          </p>
          <BackupRestore
            onComplete={async (backup, songs) => {
              const incomingSongs = songs ?? backup.songs ?? [];
              const existingSongIds = new Set((await contentRepository.load()).songs.map(song => song.id));
              const skippedTrackTitles = incomingSongs
                .filter(song => existingSongIds.has(song.id))
                .map(song => song.title.trim() || 'Untitled song');
              const summary = await repository.importWorkspace(backup, songs);
              await Promise.all([refresh(), refreshSettingsSongs()]);
              const listedTracks = skippedTrackTitles.slice(0, 3).map(title => `“${title}”`).join(', ');
              const additionalTracks = skippedTrackTitles.length > 3 ? ` and ${skippedTrackTitles.length - 3} more` : '';
              const trackSummary = skippedTrackTitles.length ? `Tracks retained: ${listedTracks}${additionalTracks}` : 'No tracks skipped';
              notify(`Backup restored: ${summary.imported} added${summary.skipped ? `, ${summary.skipped} already present` : ''}; ${trackSummary}`);
            }}
          />
        </section>
        <BackupExport
          songs={settingsSongs}
          songsLoading={settingsSongsLoading}
          textRecordCount={data.references.length + data.books.length + data.socials.length}
          backupExporting={backupExporting}
          backupExportStatus={backupExportStatus}
          preparedBackup={preparedBackup}
          onExport={downloadBackup}
          onSelectionChange={() => {
            setPreparedBackup(null);
            setBackupExportStatus('');
          }}
        />
        <section className="panel settings-card full" data-testid="panel-browser-storage-estimate">
          <h2>Browser storage estimate</h2>
          <p>See how much storage this site is using in your browser. The estimate can include data beyond CODETRY’s media.</p>
          {storageEstimate.status === 'loading' ? (
            <div className="row-meta" role="status" data-testid="status-storage-estimate-loading">Checking browser storage…</div>
          ) : storageEstimate.status === 'unavailable' ? (
            <div className="row-meta" role="status" data-testid="status-storage-estimate-unavailable">A storage estimate isn’t available in this browser.</div>
          ) : (
            <div className="row-meta" role="status" data-testid="status-storage-estimate-value">
              About {formatStorageBytes(storageEstimate.estimate.usage)} used of an estimated {formatStorageBytes(storageEstimate.estimate.quota)} site storage quota
              {storageEstimate.estimate.quota > 0
                ? ` (about ${formatStorageBytes(Math.max(0, storageEstimate.estimate.quota - storageEstimate.estimate.usage))} remaining; ${Math.min(100, Math.round((storageEstimate.estimate.usage / storageEstimate.estimate.quota) * 100))}% used)`
                : ''}.
            </div>
          )}
          <div className="search-hint" data-testid="text-storage-estimate-caveat">Estimates are approximate, may be unavailable in some browsers, and cannot guarantee an upload will save.</div>
        </section>
        <OfflineReadiness />
        <section className="panel settings-card full">
          <h2>Private by default</h2>
          <p>CODETRY stores its working data in this browser’s IndexedDB. No server, account, paid API, AI service, or external connection is involved in this workspace.</p>
          <div className="privacy-box">
            <ShieldCheck />
            <span>
              <strong>Your browser is the boundary.</strong>
              <br />
              Clearing browser site data may remove this studio. Keep a backup archive somewhere you control. Imported MP3/MP4 files are stored in this browser and are never uploaded by this app.
            </span>
          </div>
        </section>
        <section className="panel settings-card">
          <h2>Clear this workspace</h2>
          <p>Remove all locally stored tracks, mixes, and saved retry copies from this browser. Bundled default songs will not be added back. This cannot be undone.</p>
          <button
            className="button button-danger"
            data-testid="button-clear-workspace"
            onClick={() =>
              setDialog({
                title: 'Clear all local CODETRY data?',
                description: 'This removes all saved tracks, mixes, and recovery copies from this browser, and default songs will not return. Consider downloading a backup first.',
                content: (
                  <div className="modal-actions">
                    <button className="button button-ghost" data-testid="button-cancel-clear" onClick={() => setDialog(null)}>Keep my workspace</button>
                    <button
                      className="button button-danger"
                      data-testid="button-confirm-clear"
                      onClick={() => {
                        void Promise.all([repository.clear(), clearFailedMediaUploads()])
                          .then(async () => {
                            setPreparedBackup(null);
                            setBackupExportStatus('');
                            await Promise.all([refresh(), refreshSettingsSongs()]);
                            notify('Local workspace cleared');
                          })
                          .catch(e => notify(e instanceof Error ? e.message : 'Could not clear local data.'));
                        setDialog(null);
                      }}
                    >
                      Clear all data
                    </button>
                  </div>
                ),
                onClose: () => setDialog(null),
              })
            }
          >
            <Trash2 />Clear local data
          </button>
        </section>
      </div>
    </>
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/" className="brand" data-testid="link-codetry-home">
          <span className="brand-mark"><Sparkles size={17} /></span>
          <span className="brand-name">CODETRY</span>
        </Link>
        <div className="side-label">Your studio</div>
        <nav className="nav-list" aria-label="Main navigation">
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link ${location === item.href ? 'active' : ''}`}
                data-testid={item.testId}
              >
                <Icon /><span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="side-resources">
          {/* Plain anchors (not wouter Links) so these open static pages / external repo full-page. */}
          <a href="/doctrine/" className="side-resource-link" data-testid="link-doctrine-corpus">
            <BookOpen size={15} />
            <span>Doctrine corpus</span>
            <span className="side-resource-tag">CC BY 4.0</span>
          </a>
          <a
            href="https://github.com/OurHeadwaters/codetry"
            target="_blank"
            rel="noopener noreferrer"
            className="side-resource-link"
            data-testid="link-source-code"
          >
            <Code size={15} />
            <span>Source code</span>
            <span className="side-resource-tag">MIT</span>
          </a>
        </div>
        <div className="side-note"><strong>Keep it local.</strong>Your tracks and mixes stay on this device.</div>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <span className="crumb">{'CODETRY\u00A0/\u00A0'}{headerLabel.toUpperCase()}</span>
          <div className="privacy-pill" data-testid="status-local-privacy"><span className="privacy-dot" />Private · stored on this device</div>
        </header>
        {loading ? (
          <main className="content" data-testid="status-loading">
            <p className="eyebrow">Opening your studio</p>
            <div className="panel empty-state">
              <div className="empty-mark"><HardDrive /></div>
              <h3>Warming up your local library</h3>
              <p>Your music is stored in this browser. This should only take a moment.</p>
            </div>
          </main>
        ) : loadError ? (
          <main className="content">
            <p className="eyebrow">Workspace unavailable</p>
            <h1>Your local library needs attention.</h1>
            <div className="alert" data-testid="status-load-error">{loadError}</div>
            <button className="button button-primary" data-testid="button-retry-storage" onClick={() => { setLoading(true); void refresh(); }}>Retry local storage</button>
          </main>
        ) : (
          <main className="content">
            {location.startsWith('/settings') ? settingsPage : <ContentStudio notify={notify} estimateStorage={estimateBrowserStorage} />}
          </main>
        )}
      </div>
      {dialog && (
        <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) dialog.onClose(); }}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <h2 id="dialog-title">{dialog.title}</h2>
              <button className="button button-ghost button-small" aria-label="Close dialog" data-testid="button-close-dialog" onClick={dialog.onClose}><X /></button>
            </div>
            {dialog.description && <p>{dialog.description}</p>}
            {dialog.content}
          </section>
        </div>
      )}
      {toast && <div className="toast-note" role="status" data-testid="status-toast">{toast}</div>}
    </div>
  );
}

function BackupRestore({ onComplete }: { onComplete: (backup: ReturnType<typeof validateBackup>, decodedSongs?: SongProject[]) => Promise<void> }) {
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<{
    fileName: string;
    data: ReturnType<typeof validateBackup>;
    decodedSongs?: SongProject[];
    summary: ReturnType<typeof buildBackupPreview>;
  } | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [reading, setReading] = useState(false);
  const [readStatus, setReadStatus] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const chooseFile = async (file: File) => {
    if (reading || restoring) return;
    setPreview(null);
    setError('');
    setReading(true);
    setReadStatus('Checking backup…');
    try {
      if (file.name.toLowerCase().endsWith('.zip')) {
        const archive = await readBackupArchive(file, setReadStatus);
        setPreview({ fileName: file.name, ...archive });
      } else {
        validateBackupSize(file.size);
        const data = validateBackup(await file.text());
        setPreview({ fileName: file.name, data, summary: buildBackupPreview(data, file.size) });
      }
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'This backup could not be validated.';
      setError(`Could not preview “${file.name}” (${formatBytes(file.size)}): ${reason} No workspace data was changed.`);
    } finally {
      setReading(false);
      setReadStatus('');
    }
  };

  const restore = async () => {
    if (!preview || restoring) return;
    setRestoring(true);
    setError('');
    try {
      await onComplete(preview.data, preview.decodedSongs);
      setPreview(null);
    } catch (err) {
      setError(`Restore failed: ${localSaveErrorMessage(err, 'The backup could not be restored.')} No workspace data was changed.`);
    } finally {
      setRestoring(false);
    }
  };

  return (
    <>
      <input
        ref={input}
        className="file-input"
        type="file"
        disabled={reading || restoring}
        accept=".json,application/json,.zip,application/zip"
        data-testid="input-backup-file"
        onChange={e => {
          const file = e.target.files?.[0];
          e.currentTarget.value = '';
          if (file) void chooseFile(file);
        }}
      />
      <button className="button button-soft" disabled={reading || restoring} data-testid="button-choose-backup" onClick={() => input.current?.click()}>
        <Upload />Choose ZIP or JSON backup
      </button>
      {reading && <p role="status" className="search-hint" data-testid="status-backup-reading">{readStatus}</p>}
      {error && <div className="alert" role="alert" data-testid="status-backup-error">{error}</div>}
      {preview && (
        <section className="backup-preview" aria-label="Backup preview" data-testid="panel-backup-preview">
          <div className="backup-preview-head">
            <div>
              <strong>{preview.summary.mediaSelection?.scope === 'selected-media' ? 'Ready to review · Selected-media backup' : 'Ready to review'}</strong>
              <div className="row-meta">{preview.fileName}</div>
            </div>
            <span className="backup-preview-size">{formatBytes(preview.summary.backupBytes)}</span>
          </div>
          {preview.summary.mediaSelection?.scope === 'selected-media' && (
            <div className="backup-selected-notice" data-testid="text-backup-selection-notice">
              <span className="backup-selected-badge" data-testid="badge-selected-media-backup">Selected-media backup</span>
              <p>
                Includes {preview.summary.mediaSelection.includedTrackCount} of {preview.summary.mediaSelection.totalLibraryTrackCount} library track{preview.summary.mediaSelection.totalLibraryTrackCount === 1 ? '' : 's'} ({preview.summary.mediaSelection.excludedTrackCount} excluded at export). Only the selected tracks are included.
              </p>
            </div>
          )}
          <p className="backup-preview-summary">
            {preview.summary.songs.length} song{preview.summary.songs.length === 1 ? '' : 's'} · {preview.summary.mediaBytes ? `${formatBytes(preview.summary.mediaBytes)} of media` : 'No media files'}
          </p>
          {preview.summary.songs.length === 0 ? (
            <p className="backup-preview-empty" data-testid="text-backup-no-songs">This backup contains no songs.</p>
          ) : (
            <ul className="backup-song-list">
              {preview.summary.songs.map(song => (
                <li key={song.id} data-testid={`backup-preview-song-${song.id}`}>
                  <strong>{song.title}</strong>
                  {song.mediaFiles.length === 0 ? (
                    <span className="backup-media-empty">No media files</span>
                  ) : (
                    <ul>
                      {song.mediaFiles.map(media => (
                        <li key={`${media.slot}-${media.filename}`}><span>{media.slot}</span><span>{media.filename} · {formatBytes(media.bytes)}</span></li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className="modal-actions">
            <button className="button button-ghost" data-testid="button-cancel-backup-preview" disabled={restoring} onClick={() => { setPreview(null); setError(''); }}>Cancel preview</button>
            <button className="button button-primary" data-testid="button-confirm-backup-restore" disabled={restoring} onClick={() => void restore()}>
              {restoring ? 'Restoring…' : 'Restore this backup'}
            </button>
          </div>
        </section>
      )}
    </>
  );
}

export default function App() {
  return (
    <WouterRouter base={basePath}>
      <WorkspaceApp />
    </WouterRouter>
  );
}
