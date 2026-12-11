/** Small course-level language helper. Existing courses keep their English UI by default. */
export type CourseLanguage = 'en' | 'nl';
type LanguageSource = CourseLanguage | { language?: CourseLanguage } | undefined;

export function courseText(source: LanguageSource, english: string, dutch: string): string {
  const language = typeof source === 'string' ? source : source?.language;
  return language === 'nl' ? dutch : english;
}

export function courseTranslator(source: LanguageSource) {
  return (english: string, dutch: string) => courseText(source, english, dutch);
}
