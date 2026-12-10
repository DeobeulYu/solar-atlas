import { getLang, onLangChange, setLang, t } from '../i18n';
import type { Lang } from '../data/bodies';

/** Every `.lang-toggle` group (header + footer) is a two-button segmented control. */
export function initLangToggles(): void {
  const groups = document.querySelectorAll<HTMLElement>('.lang-toggle');
  const sync = (lang: Lang) => {
    groups.forEach((g) => {
      g.setAttribute('aria-label', t('lang.label'));
      g.querySelectorAll<HTMLButtonElement>('button[data-lang]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
      });
    });
  };
  groups.forEach((g) =>
    g.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-lang]');
      if (b) setLang(b.dataset.lang as Lang);
    }),
  );
  onLangChange(sync);
  sync(getLang());
}
