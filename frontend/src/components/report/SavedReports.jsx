import { Link } from 'react-router-dom';
import { useT } from '../../context/LanguageContext.jsx';
import { trackingPath } from '../../lib/guestReport.js';
import { Card } from '../Card.jsx';

/** The guest reports kept on this device, each linking to its private tracking page. */
export default function SavedReports({ reports }) {
  const t = useT();
  if (reports.length === 0) return null;
  return (
    <section aria-labelledby="saved-heading" className="flex flex-col gap-2">
      <h2 id="saved-heading" className="heading-weight m-0 text-base">
        {t('Reports from this phone')}
      </h2>
      <Card className="divide-y divide-line">
        {reports.map((item) => (
          <Link
            key={item.token}
            to={trackingPath(item.token)}
            className="flex min-h-11 items-center justify-between px-[18px] py-3 text-sm font-semibold text-ink no-underline"
          >
            <span>#{item.reference}</span>
            <span className="text-accent">{t('Track')}</span>
          </Link>
        ))}
      </Card>
    </section>
  );
}
