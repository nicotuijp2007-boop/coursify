// The signed-in learner, with links to all courses and to sign out.
import { LayoutGrid, LogOut } from 'lucide-react';
import { useAuth } from '@/state/auth';
import { courseTranslator, type CourseLanguage } from '@/lib/language';

export function AccountMenu({ showCourses = false, language }: { showCourses?: boolean; language?: CourseLanguage }) {
  const { session, signOut } = useAuth();
  const t = courseTranslator(language);
  return (
    <span className="account">
      {showCourses && <a className="btn-secondary btn-sm" href="./" title={t('All courses', 'Alle cursussen')}><LayoutGrid size={15} aria-hidden="true" /><span className="lbl">{t('All courses', 'Alle cursussen')}</span></a>}
      <span className="who small muted" title={session?.user.email}>{session?.user.email}</span>
      <button type="button" className="btn-ghost btn-sm" onClick={() => { void signOut(); }} title={t('Sign out', 'Uitloggen')}><LogOut size={15} aria-hidden="true" /><span className="lbl">{t('Sign out', 'Uitloggen')}</span></button>
    </span>
  );
}
