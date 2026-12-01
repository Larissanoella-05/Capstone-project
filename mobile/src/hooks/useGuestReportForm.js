import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useT } from '../context/LanguageContext.js';
import { api } from '../lib/api.js';
import { buildGuestPayload, validateGuestForm } from '../lib/guestReport.js';
import { loadSavedReports, saveReport } from '../lib/guestStore.js';
import { useFindMe } from './useFindMe.js';
import { usePhotoPicker } from './usePhotoPicker.js';

// The free Render server sleeps when idle and takes up to a minute to wake.
const SLOW_AFTER_MS = 5000;

/**
 * Everything the guest report screen does: the form values, the phone's location, the photo, validating,
 * sending and remembering the report. The screen only draws what this returns.
 */
export function useGuestReportForm() {
  const router = useRouter();
  const t = useT();

  const [values, setValues] = useState({
    category: '',
    placeText: '',
    contactPhone: '',
    claimedMeter: '',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [slow, setSlow] = useState(false);
  const [saved, setSaved] = useState([]);
  const photo = usePhotoPicker();

  const clearError = useCallback(
    (key) => setErrors((current) => ({ ...current, [key]: undefined })),
    []
  );
  const clearLocationError = useCallback(() => clearError('location'), [clearError]);
  const { point, locating, note: locationNote, findMe } = useFindMe(clearLocationError);

  const markers = useMemo(
    () =>
      point
        ? [{ id: 'reported-point', lat: point.latitude, lng: point.longitude, kind: 'unassigned' }]
        : [],
    [point]
  );

  useEffect(() => {
    loadSavedReports().then(setSaved);
  }, []);

  useEffect(() => {
    if (!submitting) {
      setSlow(false);
      return undefined;
    }
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [submitting]);

  /** Sets one field; `clears` names the error that typing in it should remove. */
  function setValue(name, value, clears) {
    setValues((current) => ({ ...current, [name]: value }));
    if (clears) clearError(clears);
  }

  async function send() {
    const form = { ...values, point, photo: photo.photo };
    const nextErrors = Object.fromEntries(
      Object.entries(validateGuestForm(form)).map(([key, message]) => [key, t(message)])
    );
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    try {
      const { fault } = await api('/public/faults', {
        method: 'POST',
        body: buildGuestPayload(form),
      });
      await saveReport({ token: fault.trackingToken, reference: fault.reference });
      router.replace({
        pathname: '/guest/sent/[token]',
        params: { token: fault.trackingToken, reference: fault.reference },
      });
    } catch (error) {
      setFormError(
        `${t('Your report was not sent. What you typed is still here.')} ${error.message}`
      );
      setSubmitting(false);
    }
  }

  return {
    values,
    setValue,
    errors,
    formError,
    submitting,
    slow,
    saved,
    photo,
    point,
    locating,
    locationNote,
    markers,
    findMe,
    send,
  };
}
