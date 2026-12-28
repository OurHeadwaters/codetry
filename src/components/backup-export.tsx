import { useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import {
  ARCHIVE_VERSION,
  groupSongsForBackupSelection,
  planBackupSelection,
  type BackupScopeMode,
  type BackupSelectionPlan,
} from '../lib/backup-archive';
import { getSongMediaSizes, getSongReferencedSourceIds, type SongProject } from '../lib/content-repository';
import { BACKUP_VERSION } from '../lib/repository';

const publicMixerMode=(import.meta.env as {VITE_PUBLIC_MIXER_MODE?:string}).VITE_PUBLIC_MIXER_MODE==='1';

export type PreparedBackup = {
  url: string;
  filename: string;
  mode: BackupScopeMode;
};

type BackupExportProps = {
  songs: SongProject[];
  songsLoading: boolean;
  textRecordCount: number;
  backupExporting: boolean;
  backupExportStatus: string;
  preparedBackup: PreparedBackup | null;
  onExport: (options: {
    mode: BackupScopeMode;
    selectedSongIds: Set<string>;
    includeReferencedOriginals: boolean;
  }) => Promise<void>;
  onSelectionChange: () => void;
};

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

function GroupCheckbox({
  checked,
  indeterminate,
  onChange,
  label,
  testId,
}: {
  checked: boolean;
  indeterminate: boolean;
  onChange: (next: boolean) => void;
  label: string;
  testId: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      aria-label={label}
      data-testid={testId}
      onChange={(event) => onChange(event.target.checked)}
    />
  );
}

export default function BackupExport({
  songs,
  songsLoading,
  textRecordCount,
  backupExporting,
  backupExportStatus,
  preparedBackup,
  onExport,
  onSelectionChange,
}: BackupExportProps) {
  const [mode, setMode] = useState<BackupScopeMode>('full');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [includeReferencedOriginals, setIncludeReferencedOriginals] = useState(false);

  const validSelectedIds = useMemo(() => {
    const existing = new Set(songs.map((song) => song.id));
    const next = new Set<string>();
    for (const id of selectedIds) {
      if (existing.has(id)) next.add(id);
    }
    return next;
  }, [songs, selectedIds]);

  const groups = useMemo(() => groupSongsForBackupSelection(songs), [songs]);

  const plan: BackupSelectionPlan = useMemo(
    () => planBackupSelection(songs, mode, validSelectedIds, includeReferencedOriginals),
    [songs, mode, validSelectedIds, includeReferencedOriginals],
  );

  const autoIncludedIds = useMemo(
    () => new Set(plan.includedReferencedOriginals.map((song) => song.id)),
    [plan.includedReferencedOriginals],
  );

  const referencedOriginalsBytes = useMemo(
    () => plan.referencedOriginals.reduce((sum, song) => sum + getSongMediaSizes(song).totalBytes, 0),
    [plan.referencedOriginals],
  );

  const switchMode = (nextMode: BackupScopeMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    onSelectionChange();
  };

  const toggleSong = (id: string, checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
    onSelectionChange();
  };

  const toggleGroup = (groupSongs: SongProject[], checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      for (const song of groupSongs) {
        if (checked) next.add(song.id);
        else next.delete(song.id);
      }
      return next;
    });
    onSelectionChange();
  };

  const selectAll = () => {
    setSelectedIds(new Set(songs.map((song) => song.id)));
    onSelectionChange();
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    onSelectionChange();
  };

  const isSelectedMedia = mode === 'selected-media';

  return (
    <section className="panel settings-card">
      <h2>Take your work with you</h2>
      <p>
        {publicMixerMode
          ? 'Download your songs, original media, mixes, and mix settings in one portable ZIP archive. Media is stored as files instead of expanded JSON text, and nothing is uploaded to a server.'
          : 'Download your references, books, drafts, reviews, KITT conversations, songs, and original song media in one ZIP archive. Media is stored as files instead of expanded JSON text, so there is no 50 MiB combined-media limit.'}
      </p>
      <p className="content-help">
        {publicMixerMode ? 'Archives support up to 2 GiB total and 256 MiB per media file.' : 'Archives support up to 2 GiB total, 256 MiB per media file, and 75 MiB of writing, conversations, and metadata.'}
      </p>

      <div className="backup-scope-picker" role="radiogroup" aria-label="Backup scope">
        <label className={`backup-scope-option ${mode === 'full' ? 'is-active' : ''}`}>
          <input
            type="radio"
            name="backup-scope"
            value="full"
            checked={mode === 'full'}
            disabled={backupExporting}
            data-testid="radio-backup-scope-full"
            onChange={() => switchMode('full')}
          />
          <span>
            <strong>Full library (default)</strong>
            <small>{publicMixerMode ? <>All {songs.length} saved track{songs.length === 1 ? '' : 's'} and their local media.</> : <>All writing, reviews, KITT conversations, and all {songs.length} saved track{songs.length === 1 ? '' : 's'}.</>}</small>
          </span>
        </label>
        <label className={`backup-scope-option ${isSelectedMedia ? 'is-active' : ''}`}>
          <input
            type="radio"
            name="backup-scope"
            value="selected-media"
            checked={isSelectedMedia}
            disabled={backupExporting}
            data-testid="radio-backup-scope-selected"
            onChange={() => switchMode('selected-media')}
          />
          <span>
            <strong>Selected albums &amp; tracks</strong>
            <small>{publicMixerMode ? 'Create a smaller backup with only the tracks and albums you select.' : 'Create a smaller, clearly labeled selected-media backup. Writing, reviews, and KITT history stay included.'}</small>
          </span>
        </label>
      </div>

      {isSelectedMedia && (
        <div className="backup-selector" data-testid="panel-backup-selector">
          <div className="backup-selector-head">
            <span className="field-label">Choose albums and tracks</span>
            {songs.length > 0 && (
              <div className="inline-actions">
                <button
                  type="button"
                  className="button button-ghost button-small"
                  disabled={backupExporting}
                  data-testid="button-backup-select-all"
                  onClick={selectAll}
                >
                  Select all
                </button>
                <button
                  type="button"
                  className="button button-ghost button-small"
                  disabled={backupExporting}
                  data-testid="button-backup-clear-selection"
                  onClick={clearSelection}
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          {songsLoading ? (
            <p className="search-hint" role="status">Loading saved tracks…</p>
          ) : songs.length === 0 ? (
            <p className="search-hint" data-testid="text-backup-selector-empty">
              {publicMixerMode ? 'No tracks are saved in this browser yet.' : 'No tracks are saved in this browser yet. Exporting will include your writing, reviews, and KITT conversations.'}
            </p>
          ) : (
            <div className="backup-selector-groups" data-testid="list-backup-selector-groups">
              {groups.map((group) => {
                const selectedInGroup = group.songs.filter((song) => validSelectedIds.has(song.id)).length;
                const allChecked = selectedInGroup === group.songs.length && group.songs.length > 0;
                const indeterminate = selectedInGroup > 0 && selectedInGroup < group.songs.length;
                return (
                  <div className="backup-selector-group" key={group.key} data-testid={`backup-group-${group.key}`}>
                    <label className="backup-selector-group-head">
                      <GroupCheckbox
                        checked={allChecked}
                        indeterminate={indeterminate}
                        label={`Select ${group.label}`}
                        testId={`checkbox-backup-group-${group.key}`}
                        onChange={(checked) => toggleGroup(group.songs, checked)}
                      />
                      <span className="backup-selector-group-title">
                        <strong>{group.label}</strong>
                        <span className="row-meta">
                          {selectedInGroup}/{group.songs.length} selected · {formatBytes(group.totalBytes)}
                        </span>
                      </span>
                    </label>
                    <ul className="backup-selector-tracks">
                      {group.songs.map((song) => {
                        const sizes = getSongMediaSizes(song);
                        const isChecked = validSelectedIds.has(song.id);
                        const isAutoIncluded = !isChecked && autoIncludedIds.has(song.id);
                        const hasMixSources = getSongReferencedSourceIds(song).length > 0;
                        return (
                          <li key={song.id}>
                            <label className="backup-selector-track">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                disabled={backupExporting}
                                data-testid={`checkbox-backup-song-${song.id}`}
                                onChange={(event) => toggleSong(song.id, event.target.checked)}
                              />
                              <span className="backup-selector-track-copy">
                                <span className="backup-selector-track-name">
                                  {song.title || 'Untitled track'}
                                  {song.archived && <span className="backup-tag">Archived</span>}
                                  {song.videoMixSourceIds?.length ? (
                                    <span className="backup-tag">Video mix</span>
                                  ) : hasMixSources ? (
                                    <span className="backup-tag">Mix</span>
                                  ) : null}
                                  {isAutoIncluded && <span className="backup-tag is-source">Included as mix source</span>}
                                </span>
                                <span className="row-meta">
                                  {song.archived && song.album?.trim() ? `${song.album.trim()} · ` : ''}
                                  {sizes.totalBytes > 0 ? formatBytes(sizes.totalBytes) : 'No media'}
                                </span>
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}

          {plan.referencedOriginals.length > 0 && (
            <div className="backup-provenance-box" data-testid="panel-referenced-originals">
              <label className="backup-provenance-toggle">
                <input
                  type="checkbox"
                  checked={includeReferencedOriginals}
                  disabled={backupExporting}
                  data-testid="checkbox-include-referenced-originals"
                  onChange={(event) => {
                    setIncludeReferencedOriginals(event.target.checked);
                    onSelectionChange();
                  }}
                />
                <span>
                  <strong>
                    Include {plan.referencedOriginals.length} referenced original{' '}
                    {plan.referencedOriginals.length === 1 ? 'track' : 'tracks'} (+{formatBytes(referencedOriginalsBytes)})
                  </strong>
                  <small>
                    Selected mixes reference:{' '}
                    {plan.referencedOriginals
                      .map((song) => `${song.title || 'Untitled track'}${song.archived ? ' (Archived)' : ''}`)
                      .join(', ')}
                    .{' '}
                    {includeReferencedOriginals
                      ? 'These originals will be included to keep mix provenance intact.'
                      : 'Leave unchecked to omit their media files (mix metadata will still stay attached).'}
                  </small>
                </span>
              </label>
            </div>
          )}

          <div className="backup-selection-summary" data-testid="panel-backup-selection-summary">
            <div className="backup-selection-summary-head">
              <span className="backup-selected-badge">Selected-media backup</span>
              <span className="backup-preview-size" data-testid="text-backup-estimated-bytes">
                {formatBytes(plan.estimatedMediaBytes)} media
              </span>
            </div>
            <p className="backup-selection-line" data-testid="text-backup-included-summary">
              <strong>Included:</strong> {plan.includedSongs.length} of {songs.length} track
              {songs.length === 1 ? '' : 's'}
              {plan.includedReferencedOriginals.length > 0
                ? ` (includes ${plan.includedReferencedOriginals.length} referenced original${
                    plan.includedReferencedOriginals.length === 1 ? '' : 's'
                  })`
                : ''}
              {publicMixerMode ? '.' : ' · all writing, reviews, and KITT conversations.'}
            </p>
            <p className="backup-selection-line" data-testid="text-backup-excluded-summary">
              <strong>Excluded:</strong> {plan.excludedSongs.length} track
              {plan.excludedSongs.length === 1 ? '' : 's'} omitted
              {plan.excludedSongs.length > 0 ? ` (${formatBytes(plan.excludedMediaBytes)} omitted)` : ''}.
              {plan.excludedSongs.length > 0 ? ' Excluded tracks in this browser will not be modified.' : ''}
            </p>
            {plan.excludedSongs.length > 0 && (
              <details className="backup-excluded-details" data-testid="details-backup-excluded">
                <summary>View {plan.excludedSongs.length} excluded track{plan.excludedSongs.length === 1 ? '' : 's'}</summary>
                <ul>
                  {plan.excludedSongs.map((song) => (
                    <li key={song.id}>
                      <span>
                        {song.title || 'Untitled track'}
                        {song.archived ? ' (Archived)' : ''}
                      </span>
                      <span>{formatBytes(getSongMediaSizes(song).totalBytes)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {plan.exceedsArchiveLimit && (
              <p className="alert" role="alert" data-testid="alert-backup-archive-limit">
                Selected media ({formatBytes(plan.estimatedMediaBytes)}) exceeds the 2 GiB complete-archive limit.
                Deselect some tracks before exporting.
              </p>
            )}
            {plan.oversizedFileSongs.length > 0 && (
              <p className="alert" role="alert" data-testid="alert-backup-file-limit">
                {plan.oversizedFileSongs.length === 1
                  ? `“${plan.oversizedFileSongs[0].filename}” (${formatBytes(plan.oversizedFileSongs[0].bytes)}) exceeds the 256 MiB per-file archive limit.`
                  : `${plan.oversizedFileSongs.length} selected media files exceed the 256 MiB per-file archive limit.`}
              </p>
            )}
          </div>
        </div>
      )}

      <button
        className="button button-primary"
        disabled={backupExporting}
        data-testid="button-export-backup"
        onClick={() =>
          void onExport({
            mode,
            selectedSongIds: validSelectedIds,
            includeReferencedOriginals,
          })
        }
      >
        <Download />
        {backupExporting
          ? 'Preparing backup…'
          : isSelectedMedia
            ? 'Download selected-media backup'
            : 'Download backup archive'}
      </button>

      {backupExportStatus && (
        <p className="search-hint" role="status" data-testid="status-backup-export">
          {backupExportStatus}
        </p>
      )}
      {preparedBackup && (
        <a
          className="button button-soft"
          href={preparedBackup.url}
          download={preparedBackup.filename}
          data-testid="link-download-backup"
        >
          {preparedBackup.mode === 'selected-media' ? 'Save selected-media backup' : 'Save backup archive'}
        </a>
      )}
      <div className="search-hint" data-testid="text-backup-version">
        {publicMixerMode ? (
          <>
            Archive version {ARCHIVE_VERSION} · JSON version {BACKUP_VERSION} restores still supported ·{' '}
            {isSelectedMedia ? `${plan.includedSongs.length} of ${songs.length} tracks selected` : `all ${songs.length} tracks included`}
          </>
        ) : (
          <>
            Archive version {ARCHIVE_VERSION} · JSON version {BACKUP_VERSION} restores still supported · {textRecordCount}{' '}
            text workspace items; {isSelectedMedia ? `${plan.includedSongs.length} of ${songs.length} songs` : 'all songs'}{' '}
            and KITT history included
          </>
        )}
      </div>
    </section>
  );
}
