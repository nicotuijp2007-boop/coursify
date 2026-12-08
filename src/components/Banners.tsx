// Persistent notices: database engine problems, saved progress that could not be read or sent.
import { CircleAlert, TriangleAlert } from 'lucide-react';
import { courseTranslator } from '@/lib/language';
import { useApp } from '@/state/app';

export function Banners() {
  const { status, storageIssue, saveFailed, cloud, source, isSql, course } = useApp();
  const t = courseTranslator(course);
  return (
    <>
      {isSql && status.state === 'unavailable' && (
        <div className="banner" data-tone="err" role="alert"><CircleAlert size={20} aria-hidden="true" />
          <div><strong>The in-page database could not start in this browser.</strong>
            You can still read every lesson and see the expected outputs; run your SQL in the Supabase SQL editor instead. Reloading the page tries again.</div></div>
      )}
      {isSql && status.state === 'error' && (
        <div className="banner" data-tone="err" role="alert"><CircleAlert size={20} aria-hidden="true" />
          <div><strong>The practice database for this lesson could not be built.</strong>Use Reset database to try again. If it keeps failing, reload the page.</div></div>
      )}
      {cloud === 'failed' && (
        <div className="banner" data-tone="warn" role="alert"><TriangleAlert size={20} aria-hidden="true" />
          <div><strong>{t('Your latest progress has not reached your account yet.', 'Je nieuwste voortgang is nog niet opgeslagen in je account.')}</strong>
            {saveFailed ? t('Keep this tab open: it keeps trying and saves as soon as the connection is back.', 'Laat dit tabblad open. Het opslaan wordt opnieuw geprobeerd zodra er verbinding is.') : t('It is kept in this browser and sent as soon as the connection is back.', 'Je voortgang blijft in deze browser bewaard en wordt verzonden zodra er weer verbinding is.')}</div></div>
      )}
      {source === 'imported' && cloud === 'saved' && (
        <div className="banner" data-tone="ok" role="status"><CircleAlert size={20} aria-hidden="true" />
          <div><strong>{t('Progress from this browser was added to your account.', 'De voortgang uit deze browser is toegevoegd aan je account.')}</strong>{t('From now on it follows you to every device you sign in on.', 'Je voortgang is nu beschikbaar op elk apparaat waarop je inlogt.')}</div></div>
      )}
      {(storageIssue?.kind === 'malformed' || storageIssue?.kind === 'repaired') && (
        <div className="banner" data-tone="warn"><TriangleAlert size={20} aria-hidden="true" />
          <div><strong>{t('Some saved progress could not be read.', 'Een deel van de opgeslagen voortgang kon niet worden gelezen.')}</strong>
            {storageIssue.kind === 'repaired' ? t(`These parts were reset: ${storageIssue.fields.join(', ')}. `, `Deze onderdelen zijn opnieuw ingesteld: ${storageIssue.fields.join(', ')}. `) : t('The course started with fresh progress. ', 'De cursus is gestart met nieuwe voortgang. ')}
            {storageIssue.backupKey ? t(`A copy of the original data is kept in this browser under "${storageIssue.backupKey}".`, `Een kopie van de oorspronkelijke gegevens is in deze browser bewaard onder "${storageIssue.backupKey}".`) : ''}</div></div>
      )}

    </>
  );
}
