import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { photoProblem, photoToDataUrl } from '../lib/photo.js';
import {
  SAVED_REPORTS_KEY,
  buildGuestPayload,
  locationErrorMessage,
  parseSavedReports,
  pointFromPosition,
  rememberReport,
  validateGuestForm,
} from '../lib/guestReport.js';
import { useT } from '../context/LanguageContext.jsx';

const LOCATION_OPTIONS = { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 };

/** Reports kept in this browser, so "my reports on this phone" works without an account. */
function loadSaved() {
  try {
    return parseSavedReports(localStorage.getItem(SAVED_REPORTS_KEY));
  } catch {
    return [];
  }
}

function saveReport(entry) {
  try {
    localStorage.setItem(
      SAVED_REPORTS_KEY,
      JSON.stringify(rememberReport(loadSaved(), { ...entry, savedAt: Date.now() }))
    );
  } catch {
    // Storage can be blocked; the reference and link on the next page are still shown.
  }
}

/**
 * Everything the guest report page does: the form values, finding the phone's location, reading a photo,
 * validating, sending, and remembering the report. The page only draws what this returns.
 */
export function useGuestReport() {
  const navigate = useNavigate();
  const t = useT();

  const [values, setValues] = useState({
    category: '',
    placeText: '',
    contactPhone: '',
    claimedMeter: '',
    description: '',
    website: '', // hidden field: people leave it empty
  });
  const [point, setPoint] = useState(null); // { latitude, longitude, accuracyM }
  const [photo, setPhoto] = useState(null); // { name, dataUrl }
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [saved] = useState(loadSaved);

  const markers = useMemo(
    () =>
      point
        ? [
            {
              id: 'reported-point',
              lat: point.latitude,
              lng: point.longitude,
              kind: 'unassigned',
              label: t('Where the fault is'),
            },
          ]
        : [],
    [point, t]
  );

  function clearError(key) {
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  /** Sets one field; `clears` names the error that typing in it should remove. */
  function setValue(name, value, clears) {
    setValues((current) => ({ ...current, [name]: value }));
    if (clears) clearError(clears);
  }

  function findMe() {
    setLocationNote('');
    if (!('geolocation' in navigator)) {
      setLocationNote(t(locationErrorMessage(0)));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setPoint(pointFromPosition(position));
        clearError('location');
        setLocating(false);
      },
      (error) => {
        setLocationNote(t(locationErrorMessage(error.code)));
        setLocating(false);
      },
      LOCATION_OPTIONS
    );
  }

  async function choosePhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const problem = photoProblem(file);
    if (problem) {
      setErrors((current) => ({ ...current, photo: t(problem) }));
      return;
    }
    try {
      setPhoto({ name: file.name, dataUrl: await photoToDataUrl(file) });
      clearError('photo');
    } catch (error) {
      setErrors((current) => ({ ...current, photo: error.message }));
    }
  }

  async function submit(event) {
    event.preventDefault();
    const { website, ...fields } = values;
    const form = { ...fields, point, photo };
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
        body: { ...buildGuestPayload(form), website },
      });
      saveReport({ token: fault.trackingToken, reference: fault.reference });
      navigate(`/report/sent/${fault.trackingToken}`, {
        replace: true,
        state: { reference: fault.reference, sms: fault.sms },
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
    point,
    photo,
    setPhoto,
    locating,
    locationNote,
    errors,
    formError,
    submitting,
    saved,
    markers,
    findMe,
    choosePhoto,
    submit,
  };
}
