import { useState } from 'react';
import { useT } from '../context/LanguageContext.js';
import { pickAndPreparePhoto } from '../lib/photo.js';

/** The photo a report may carry: picking it from the camera or library, the busy state and any failure. */
export function usePhotoPicker() {
  const t = useT();
  const [photo, setPhoto] = useState(null); // { name, uri, dataUrl }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function choose(source) {
    setBusy(true);
    try {
      const picked = await pickAndPreparePhoto(source);
      if (picked) {
        setPhoto(picked);
        setError('');
      }
    } catch (problem) {
      setError(t(problem.message));
    } finally {
      setBusy(false);
    }
  }

  return { photo, busy, error, choose, remove: () => setPhoto(null) };
}
