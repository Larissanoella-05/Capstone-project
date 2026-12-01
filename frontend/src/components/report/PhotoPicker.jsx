import { Camera, Upload, X } from 'lucide-react';
import { useT } from '../../context/LanguageContext.jsx';

const TILE =
  'flex min-h-[88px] cursor-pointer flex-col items-center justify-center gap-2 rounded-control border border-dashed border-border bg-white px-3 py-4 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink';

/** An optional photo: take one with the camera or choose a file, then show it with a remove button. */
export default function PhotoPicker({ photo, error, onChoose, onRemove }) {
  const t = useT();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="eyebrow flex justify-between">
        <span>{t('Photo')}</span>
        <span>{t('(optional)')}</span>
      </div>
      {photo ? (
        <div className="flex items-center gap-3 rounded-control border border-border bg-white p-2">
          <img
            src={photo.dataUrl}
            alt={t('Selected fault')}
            className="h-16 w-16 rounded-control border border-line object-cover"
          />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{photo.name}</span>
          <button
            type="button"
            className="btn btn-outline px-3"
            aria-label={t('Remove photo')}
            onClick={onRemove}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <label className={TILE}>
            <Camera size={26} strokeWidth={1.75} aria-hidden="true" />
            <span className="text-xs font-semibold">{t('Take a photo')}</span>
            <input
              id="photo-camera"
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={onChoose}
            />
          </label>
          <label className={TILE}>
            <Upload size={26} strokeWidth={1.75} aria-hidden="true" />
            <span className="text-xs font-semibold">{t('Choose a photo')}</span>
            <input
              id="photo-file"
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={onChoose}
            />
          </label>
        </div>
      )}
      {error && <span className="text-sm font-semibold text-red">{error}</span>}
    </div>
  );
}
