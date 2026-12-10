import { CHEERS, QUESTIONS, type Question } from '../data/quiz';
import type { Lang } from '../data/bodies';
import { getLang, onLangChange, t } from '../i18n';
import { openModal, modalOpen } from './modal';
import { multiverse } from './multiverse';

/**
 * "Check what you learned": 3 random questions, typed answers in Thai or English.
 * Close answers count — the matcher forgives typos, missing tone marks and extra words.
 * Ends with Orbi, a small original mascot whose face and words depend on the score.
 */
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/* ------------------------------------------------------------------ fuzzy matching */
const FILLER = /^(the|a|an|planet|dwarfplanet|moon|it is|its|ดาวเคราะห์แคระ|ดาวเคราะห์|ดวงจันทร์|ดาว|ดวง|คือ)/;
const TAIL = /(ครับ|ค่ะ|คะ|นะ|จ้า|จ้ะ|ดวง)$/;
const THAI_DIGITS = '๐๑๒๓๔๕๖๗๘๙';

export function norm(s: string): string {
  let x = s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[๐-๙]/g, (d) => String(THAI_DIGITS.indexOf(d)))
    .replace(/[₂]/g, '2')
    .replace(/[\s.,!?'’"“”\-–—_()/:;]+/g, '');
  for (let i = 0; i < 3; i++) x = x.replace(FILLER, '').replace(TAIL, '');
  return x;
}
/** Thai without tone marks / short-vowel marks (common typing slips). */
const loose = (s: string) => s.replace(/[ัิ-ฺ็-๎]/g, '');

function lev(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (!m || !n) return m + n;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

export type Verdict = 'exact' | 'close' | 'wrong';

export function judge(q: Question, raw: string): Verdict {
  const u = norm(raw);
  if (!u) return 'wrong';
  if (q.num) {
    const n = parseFloat(u.replace(/[^\d.]/g, ''));
    if (!Number.isNaN(n) && /\d/.test(u)) return n === q.num.value ? 'exact' : Math.abs(n - q.num.value) <= q.num.tol ? 'close' : 'wrong';
  }
  let best: Verdict = 'wrong';
  for (const ans of q.answers) {
    const a = norm(ans);
    if (!a) continue;
    if (u === a) return 'exact';
    if (a.length >= 3 && u.includes(a)) best = 'close';
    for (const [x, y] of [
      [u, a],
      [loose(u), loose(a)],
    ]) {
      const d = lev(x, y);
      const L = Math.max(x.length, y.length);
      const ok = L <= 2 ? d === 0 : L <= 5 ? d <= 1 : 1 - d / L >= 0.72;
      if (ok) best = d === 0 ? 'exact' : best === 'exact' ? best : 'close';
    }
    if (best === 'exact') return best;
  }
  return best;
}

/* ------------------------------------------------------------------ mascot */
/** Orbi: a little ringed planet with a star antenna. 0–3 = comfort / proud / happy / overjoyed. */
function orbi(mood: number): string {
  const eyes = [
    // gentle, kind eyes with a sparkle
    '<path d="M70 92q8-7 16 0M114 92q8-7 16 0" class="o-ink" fill="none" stroke-width="5" stroke-linecap="round"/><circle cx="80" cy="86" r="2" fill="#fff"/>',
    // round eyes with shine
    '<circle cx="78" cy="90" r="8" class="o-inkf"/><circle cx="122" cy="90" r="8" class="o-inkf"/><circle cx="81" cy="87" r="3" fill="#fff"/><circle cx="125" cy="87" r="3" fill="#fff"/>',
    // happy ^ ^
    '<path d="M68 94q10-14 20 0M112 94q10-14 20 0" class="o-ink" fill="none" stroke-width="6" stroke-linecap="round"/>',
    // star eyes
    '<path d="M78 78l3.5 8 8.5.8-6.5 5.6 2 8.4L78 96.6 70.5 100.8l2-8.4-6.5-5.6 8.5-.8z" fill="#ffd93b" class="o-line"/><path d="M122 78l3.5 8 8.5.8-6.5 5.6 2 8.4-7.5-4.2-7.5 4.2 2-8.4-6.5-5.6 8.5-.8z" fill="#ffd93b" class="o-line"/>',
  ][mood];
  const mouth = [
    '<path d="M90 114q10 6 20 0" class="o-ink" fill="none" stroke-width="5" stroke-linecap="round"/>',
    '<path d="M86 110q14 14 28 0" class="o-ink" fill="none" stroke-width="5" stroke-linecap="round"/>',
    '<path d="M84 108q16 22 32 0z" class="o-inkf"/><path d="M92 116q8 6 16 0" fill="#ff7aa8"/>',
    '<path d="M80 106q20 30 40 0z" class="o-inkf"/><path d="M90 118q10 9 20 0" fill="#ff7aa8"/>',
  ][mood];
  const arms = [
    // hugging a heart
    '<path d="M52 118q20 22 44 14M148 118q-20 22-44 14" class="o-ink" fill="none" stroke-width="7" stroke-linecap="round"/><path d="M100 150c-14-10-20-18-12-24 5-4 10-1 12 3 2-4 7-7 12-3 8 6 2 14-12 24z" fill="#ff5c8a" class="o-line"/>',
    // thumbs up
    '<path d="M50 120q-14 6-12 22M150 116q16-10 18-26" class="o-ink" fill="none" stroke-width="7" stroke-linecap="round"/><rect x="160" y="74" width="14" height="18" rx="4" fill="#ffe1ec" class="o-line"/>',
    // waving
    '<path d="M50 120q-16 0-20 18M150 112q20-18 14-40" class="o-ink" fill="none" stroke-width="7" stroke-linecap="round"/>',
    // both arms up
    '<path d="M54 108q-22-14-22-40M146 108q22-14 22-40" class="o-ink" fill="none" stroke-width="7" stroke-linecap="round"/>',
  ][mood];
  const extra = [
    '<text x="150" y="60" class="o-fx">♡</text>',
    '<text x="152" y="62" class="o-fx">✦</text>',
    '<text x="38" y="58" class="o-fx">♪</text><text x="160" y="52" class="o-fx">✦</text>',
    '<g class="o-confetti"><rect x="24" y="30" width="8" height="8" fill="#ff2bd6"/><rect x="170" y="26" width="8" height="8" fill="#20e3ff"/><rect x="40" y="150" width="7" height="7" fill="#ffd93b"/><rect x="164" y="150" width="7" height="7" fill="#7cff6b"/><circle cx="100" cy="14" r="5" fill="#ffd93b"/></g>',
  ][mood];
  return `<svg class="orbi orbi--${mood}" viewBox="0 0 200 180" aria-hidden="true">
    ${extra}
    <path d="M100 26v-10" class="o-ink" stroke-width="4"/><path d="M100 4l3 6 7 .6-5.3 4.6 1.7 6.8-6.4-3.6-6.4 3.6 1.7-6.8-5.3-4.6 7-.6z" fill="#ffd93b" class="o-line"/>
    <ellipse cx="100" cy="104" rx="92" ry="22" fill="none" stroke="#20e3ff" stroke-width="7" class="o-ring-back"/>
    ${arms}
    <circle cx="100" cy="98" r="58" fill="#b9a6ff" class="o-line"/>
    <path d="M56 80q20-10 30 4M120 66q12 2 20 12" fill="none" stroke="#9c86f5" stroke-width="6" stroke-linecap="round"/>
    <circle cx="66" cy="108" r="8" fill="#ff9cc2" opacity=".8"/><circle cx="134" cy="108" r="8" fill="#ff9cc2" opacity=".8"/>
    ${eyes}${mouth}
    <path d="M8 104q92 34 184 0" fill="none" stroke="#20e3ff" stroke-width="7" class="o-ring-front"/>
  </svg>`;
}

/* ------------------------------------------------------------------ UI */
let current: Question[] = [];
let answers: string[] = [];
let result: Verdict[] | null = null;

function pick(): Question[] {
  const pool = [...QUESTIONS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}

function formHtml(lang: Lang): string {
  const other: Lang = lang === 'th' ? 'en' : 'th';
  return `<p class="modal__kind">${esc(t('quiz.kind'))}</p>
    <h3 class="modal__title" id="modal-title"><span>${esc(t('quiz.title'))}</span></h3>
    <p class="modal__lead">${esc(t('quiz.lead'))}</p>
    <form class="quiz" novalidate>
      ${current
        .map(
          (q, i) => `<div class="quiz__q">
        <label for="quiz-${i}"><span class="quiz__n">${i + 1}</span><span><b>${esc(q.q[lang])}</b><small lang="${other}">${esc(q.q[other])}</small></span></label>
        <input id="quiz-${i}" name="a${i}" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(answers[i] ?? '')}" placeholder="${esc(t('quiz.placeholder'))}" ${i === 0 ? 'autofocus' : ''}/>
      </div>`,
        )
        .join('')}
      <div class="modal__actions"><button type="submit" class="btn">${esc(t('quiz.check'))}</button><button type="button" class="btn btn--ghost" data-quiz-new>${esc(t('quiz.new'))}</button></div>
    </form>`;
}

function resultHtml(lang: Lang): string {
  const v = result!;
  const score = v.filter((x) => x !== 'wrong').length;
  const other: Lang = lang === 'th' ? 'en' : 'th';
  return `<p class="modal__kind">${esc(t('quiz.kind'))}</p>
    <div class="quiz__hero">
      ${orbi(score)}
      <div class="quiz__bubble" role="status"><b>${score} / 3</b><p>${esc(CHEERS[score][lang])}</p><small lang="${other}">${esc(CHEERS[score][other])}</small></div>
    </div>
    <h3 class="modal__title" id="modal-title"><span>${esc(t('quiz.answers'))}</span></h3>
    <ol class="quiz__res">${current
      .map((q, i) => {
        const r = v[i];
        const mark = r === 'exact' ? '✓' : r === 'close' ? '≈✓' : '✗';
        return `<li class="is-${r}"><span class="quiz__mark" aria-hidden="true">${mark}</span><div>
          <b>${esc(q.q[lang])}</b>
          <p>${esc(t('quiz.yours'))}: <em>${esc(answers[i] || '—')}</em>${r === 'close' ? ` <span class="quiz__close">${esc(t('quiz.close'))}</span>` : ''}</p>
          <p>${esc(t('quiz.correct'))}: <strong>${esc(q.show[lang])}</strong> <small lang="${other}">(${esc(q.show[other])})</small></p>
          <p class="quiz__why">${esc(q.explain[lang])}</p>
        </div></li>`;
      })
      .join('')}</ol>
    <div class="modal__actions"><button type="button" class="btn" data-quiz-new autofocus>${esc(t('quiz.again'))}</button></div>`;
}

function render(): void {
  const lang = getLang();
  const host = openModal(result ? resultHtml(lang) : formHtml(lang), 'quiz');
  const form = host.querySelector<HTMLFormElement>('form');
  form?.addEventListener('input', () => {
    answers = current.map((_, i) => (form.elements.namedItem(`a${i}`) as HTMLInputElement).value);
  });
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    answers = current.map((_, i) => (form.elements.namedItem(`a${i}`) as HTMLInputElement).value);
    result = current.map((q, i) => judge(q, answers[i]));
    const score = result.filter((x) => x !== 'wrong').length;
    multiverse.burst(score === 3 ? 1 : 0.5, score === 3 ? 0.8 : 0.4, 'tap');
    render();
  });
  host.querySelectorAll('[data-quiz-new]').forEach((b) =>
    b.addEventListener('click', () => {
      start();
    }),
  );
}

function start(): void {
  current = pick();
  answers = [];
  result = null;
  render();
}

export function initQuiz(): void {
  // a pop-in button once the visitor reaches the end, plus a permanent one in the footer
  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'quiz-fab';
  fab.hidden = true;
  fab.innerHTML = `<span class="quiz-fab__q" aria-hidden="true">?</span><span class="quiz-fab__t"></span>`;
  document.body.appendChild(fab);
  const footBtn = document.querySelector<HTMLButtonElement>('[data-quiz]');
  const label = () => {
    fab.querySelector('.quiz-fab__t')!.textContent = t('quiz.fab');
    if (footBtn) footBtn.textContent = t('quiz.fab');
  };
  label();
  onLangChange(() => {
    label();
    if (modalOpen() && current.length && document.querySelector('.modal__box--quiz')) render();
  });
  fab.addEventListener('click', start);
  footBtn?.addEventListener('click', start);
  let shown = false;
  const check = () => {
    const end = document.documentElement.scrollHeight - innerHeight;
    const near = scrollY > end - innerHeight * 0.9;
    if (near !== shown) {
      shown = near;
      fab.hidden = !near;
      if (near) {
        fab.classList.remove('is-in');
        void fab.offsetWidth;
        fab.classList.add('is-in');
      }
    }
  };
  addEventListener('scroll', check, { passive: true });
  check();
}
