import { LocateFixed, MapPin } from 'lucide-react';
import { useT } from '../../context/LanguageContext.jsx';
import { accuracyText } from '../../lib/guestReport.js';
import { Card } from '../Card.jsx';
import { Field } from '../Field.jsx';
import MapView from '../MapView.jsx';

/** "Where is the fault?": the phone's location with a small map, and a written description of the place. */
export default function LocationCard({
  point,
  markers,
  locating,
  note,
  onFindMe,
  placeText,
  onPlaceChange,
  error,
}) {
  const t = useT();
  return (
    <Card className="flex flex-col gap-3 px-[18px] py-4">
      <div className="heading-weight flex items-center gap-2 text-lg">
        <MapPin size={18} className="shrink-0 text-accent" aria-hidden="true" />
        {t('Where is the fault?')}
      </div>
      <button
        type="button"
        className="btn btn-accent w-full"
        onClick={onFindMe}
        disabled={locating}
      >
        <LocateFixed size={18} aria-hidden="true" />
        {locating
          ? t('Finding your location…')
          : point
            ? t('Update my location')
            : t('Use my location')}
      </button>
      {point && (
        <div role="status" className="text-sm">
          <div className="font-semibold">{t('Location found')}</div>
          <div className="text-grey">{accuracyText(point.accuracyM, t)}</div>
          <div className="text-xs text-grey">
            {t('If the fault is somewhere else, describe where below.')}
          </div>
        </div>
      )}
      {note && (
        <p role="alert" className="m-0 text-sm font-semibold text-red">
          {note}
        </p>
      )}
      {point && (
        <div className="overflow-hidden rounded-control">
          <MapView
            markers={markers}
            interactive={false}
            className="h-40"
            ariaLabel={t('Map showing the location your phone found')}
          />
        </div>
      )}
      <Field
        id="place"
        label={t('Describe the place')}
        hint={point ? t('(optional)') : undefined}
        error={error}
        help={t('Village, cell, a landmark, or the house number.')}
      >
        <textarea
          id="place"
          rows={2}
          className="field"
          placeholder={t('For example: near the blue gate, Kibenga cell')}
          value={placeText}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'place-error' : 'place-help'}
          onChange={(event) => onPlaceChange(event.target.value)}
        />
      </Field>
    </Card>
  );
}
