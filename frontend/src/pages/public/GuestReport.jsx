import { TriangleAlert } from 'lucide-react';
import { CATEGORIES } from '../../lib/format.js';
import { errorSummary } from '../../lib/formErrors.js';
import { useGuestReport } from '../../hooks/useGuestReport.js';
import { useT } from '../../context/LanguageContext.jsx';
import { CategoryOption, Field } from '../../components/Field.jsx';
import { ErrorSummary, FormError } from '../../components/States.jsx';
import LocationCard from '../../components/report/LocationCard.jsx';
import PhotoPicker from '../../components/report/PhotoPicker.jsx';
import SavedReports from '../../components/report/SavedReports.jsx';

// The fields in page order, for the "There is a problem" summary.
const FIELDS = [
  { key: 'category', id: 'category-group' },
  { key: 'location', id: 'place' },
  { key: 'contactPhone', id: 'contact-phone' },
  { key: 'claimedMeter', id: 'meter' },
  { key: 'description', id: 'description' },
  { key: 'photo', id: 'photo-camera' },
];

/** The report form for someone without an account. The logic is in `useGuestReport`; this draws it. */
export default function GuestReport() {
  const t = useT();
  const form = useGuestReport();
  const { values, setValue, errors } = form;

  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-3.5">
      <div>
        <h1 className="display text-[26px]">{t('Report a fault')}</h1>
        <p className="mb-0 mt-1.5 text-sm text-grey">
          {t('No account needed. It takes about a minute.')}
        </p>
      </div>

      <p className="m-0 flex items-start gap-2.5 rounded-card border border-red bg-white p-4 text-[13px]">
        <TriangleAlert size={18} className="mt-0.5 shrink-0 text-red" aria-hidden="true" />
        <span>
          {t('If you can see a fallen, sparking or exposed wire, stay away from it and call')}{' '}
          <strong>2727</strong>{' '}
          {t('now. This report is for the pilot and is not an emergency line.')}
        </span>
      </p>

      <ErrorSummary items={errorSummary(errors, FIELDS)} />

      <div className="grid gap-3.5 lg:grid-cols-2 lg:items-start lg:gap-8">
        <div className="flex min-w-0 flex-col gap-3.5">
          <fieldset id="category-group" className="m-0 flex min-w-0 flex-col border-0 p-0">
            <legend className="heading-weight mb-3 p-0 text-lg">{t('What is the problem?')}</legend>
            <div className="grid gap-2.5">
              {CATEGORIES.map((item) => (
                <CategoryOption
                  key={item.value}
                  name="category"
                  value={item.value}
                  label={t(item.label)}
                  hint={t(item.hint)}
                  checked={values.category === item.value}
                  onChange={() => setValue('category', item.value, 'category')}
                />
              ))}
            </div>
            {errors.category && (
              <span className="mt-2 text-sm font-semibold text-red">{errors.category}</span>
            )}
          </fieldset>
        </div>

        <div className="flex min-w-0 flex-col gap-3.5">
          <LocationCard
            point={form.point}
            markers={form.markers}
            locating={form.locating}
            note={form.locationNote}
            onFindMe={form.findMe}
            placeText={values.placeText}
            onPlaceChange={(text) => setValue('placeText', text, 'location')}
            error={errors.location}
          />

          <Field
            id="contact-phone"
            label={t('Your phone number')}
            error={errors.contactPhone}
            help={t(
              'We use it to text you updates about this fault only, and so the technician can call you.'
            )}
          >
            <input
              id="contact-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="078 123 4567"
              className="field"
              value={values.contactPhone}
              aria-invalid={Boolean(errors.contactPhone)}
              aria-describedby={errors.contactPhone ? 'contact-phone-error' : 'contact-phone-help'}
              onChange={(event) => setValue('contactPhone', event.target.value, 'contactPhone')}
            />
          </Field>
        </div>
      </div>

      <div className="grid gap-3.5 lg:grid-cols-2 lg:items-start lg:gap-8">
        <div className="flex min-w-0 flex-col gap-3.5">
          <Field
            id="description"
            label={t('What happened?')}
            hint={t('(optional)')}
            error={errors.description}
          >
            <textarea
              id="description"
              rows={4}
              className="field"
              placeholder={t('Describe the problem')}
              value={values.description}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? 'description-error' : undefined}
              onChange={(event) => setValue('description', event.target.value)}
            />
          </Field>

          <Field
            id="meter"
            label={t('Meter number')}
            hint={t('(optional)')}
            error={errors.claimedMeter}
            help={t(
              'Printed on your meter and on your token receipt. It helps us match your report; it is not checked.'
            )}
          >
            <input
              id="meter"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              className="field"
              value={values.claimedMeter}
              aria-invalid={Boolean(errors.claimedMeter)}
              aria-describedby={errors.claimedMeter ? 'meter-error' : 'meter-help'}
              onChange={(event) => setValue('claimedMeter', event.target.value)}
            />
          </Field>
        </div>

        <PhotoPicker
          photo={form.photo}
          error={errors.photo}
          onChoose={form.choosePhoto}
          onRemove={() => form.setPhoto(null)}
        />
      </div>

      {/* Hidden from people; a simple bot fills every field it finds. */}
      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label>
          {t('Leave this empty')}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={values.website}
            onChange={(event) => setValue('website', event.target.value)}
          />
        </label>
      </div>

      <FormError>{form.formError}</FormError>

      <div className="sticky-bar">
        <button
          type="submit"
          className="btn btn-accent btn-lg w-full lg:w-auto lg:px-12"
          disabled={form.submitting}
        >
          {form.submitting ? t('Sending…') : t('Send report')}
        </button>
      </div>

      <SavedReports reports={form.saved} />
    </form>
  );
}
