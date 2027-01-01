import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  QUIZ_QUESTIONS,
  QUIZ_QUESTION_COUNT,
  QUIZ_STYLES,
  QUIZ_UI,
  quizCapsuleHref,
  quizSummaryText,
  scoreQuiz,
  type QuizLang,
} from '../src/lib/couplesQuiz/model';
import { FUNNEL_EVENTS, trackFunnel } from '../src/lib/analytics';
import { posterFieldAt } from '../src/lib/newYearCard/scene';
import { buildCardPreset } from '../src/lib/newYearCard/model';
import { renderManagePage, renderMissingPage, renderRecipientPage } from '../functions/_shared/capsulePage';

const LANGS: QuizLang[] = ['en', 'fr', 'es'];

describe('couples quiz model', () => {
  it('has 10 questions per language, each with the 4 style keys once', () => {
    for (const lang of LANGS) {
      expect(QUIZ_QUESTIONS[lang]).toHaveLength(QUIZ_QUESTION_COUNT);
      for (const q of QUIZ_QUESTIONS[lang]) {
        expect(q.choices.map((c) => c.key).sort()).toEqual([...QUIZ_STYLES].sort());
        for (const c of q.choices) expect(c.text.trim().length).toBeGreaterThan(3);
      }
    }
  });

  it('every style is reachable as the primary result', () => {
    for (const key of QUIZ_STYLES) {
      const r = scoreQuiz(Array(10).fill(key));
      expect(r.primary).toBe(key);
      expect(r.secondary).toBeNull();
      expect(r.percents[key]).toBe(100);
      expect(r.answered).toBe(10);
    }
  });

  it('percents always sum to 100', () => {
    const answers = ['sweet', 'sweet', 'sweet', 'funny', 'funny', 'funny', 'coupons', 'coupons', 'long-distance', 'sweet'] as const;
    const r = scoreQuiz(answers);
    expect(Object.values(r.percents).reduce((a, b) => a + b, 0)).toBe(100);
    expect(r.primary).toBe('sweet');
    expect(r.secondary).toBe('funny');
  });

  it('breaks ties by the last answer, then by tie order', () => {
    const tieLastFunny = ['sweet', 'sweet', 'sweet', 'funny', 'funny', 'coupons', 'long-distance', 'coupons', 'long-distance', 'funny'] as const;
    expect(scoreQuiz(tieLastFunny).primary).toBe('funny');
    // Tie between sweet and coupons where Q10 is neither → sweet (first in QUIZ_TIE_ORDER).
    const tieOrder = ['coupons', 'coupons', 'coupons', 'sweet', 'sweet', 'sweet', 'funny', 'funny', 'long-distance', 'long-distance'] as const;
    expect(scoreQuiz(tieOrder).primary).toBe('sweet');
  });

  it('ignores unanswered or invalid answers', () => {
    const r = scoreQuiz(['funny', null, undefined, 'nope' as never]);
    expect(r.answered).toBe(1);
    expect(r.primary).toBe('funny');
  });

  it('builds a preset capsule link with a 3-day default', () => {
    expect(quizCapsuleHref('/valentine-love-notes/', 'funny')).toBe('/valentine-love-notes/#preset=funny&days=3');
    expect(quizCapsuleHref('/fr/capsule-mots-doux-saint-valentin/', 'coupons', 14)).toBe('/fr/capsule-mots-doux-saint-valentin/#preset=coupons&days=14');
  });

  it('summary text names the style and the URL, no template holes', () => {
    for (const lang of LANGS) {
      const r = scoreQuiz(Array(10).fill('long-distance'));
      const text = quizSummaryText(lang, r, 'https://countelle.com/couples-quiz/');
      expect(text).toContain(QUIZ_UI[lang].styles['long-distance'].name);
      expect(text).toContain('https://countelle.com/couples-quiz/');
      expect(text).not.toMatch(/\{\w+\}/);
    }
  });

  it('quiz and analytics sources never fetch, store or inject HTML', () => {
    for (const f of ['src/lib/couplesQuiz/model.ts', 'src/components/CouplesQuizTool.astro', 'src/lib/analytics.ts']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|\bfetch\(|XMLHttpRequest|localStorage|sessionStorage|document\.cookie|sendBeacon/);
    }
  });
});

describe('funnel analytics allowlist', () => {
  it('no-ops without Clarity', () => {
    expect(trackFunnel('quiz_started', {}, {})).toBe(false);
    expect(trackFunnel('quiz_started', {}, undefined)).toBe(false);
  });

  it('sends only allowlisted events and enum tags', () => {
    const clarity = vi.fn();
    expect(trackFunnel('quiz_completed', { quiz_result: 'funny', locale: 'fr' }, { clarity })).toBe(true);
    expect(clarity).toHaveBeenCalledWith('set', 'quiz_result', 'funny');
    expect(clarity).toHaveBeenCalledWith('set', 'locale', 'fr');
    expect(clarity).toHaveBeenCalledWith('event', 'quiz_completed');

    clarity.mockClear();
    // Free text (a name, an email) in a tag is dropped; unknown tag keys are dropped.
    trackFunnel('capsule_autofill', { preset: 'Alice <a@b.c>' as never, name: 'Alice' } as never, { clarity });
    expect(clarity.mock.calls).toEqual([['event', 'capsule_autofill']]);

    clarity.mockClear();
    expect(trackFunnel('user_email' as never, {}, { clarity })).toBe(false);
    expect(clarity).not.toHaveBeenCalled();
  });

  it('event names are short snake_case identifiers', () => {
    for (const e of FUNNEL_EVENTS) expect(e).toMatch(/^[a-z][a-z0-9_]{2,40}$/);
  });

  it('swallows Clarity errors', () => {
    const clarity = () => {
      throw new Error('boom');
    };
    expect(trackFunnel('quiz_started', {}, { clarity })).toBe(false);
  });
});

describe('/c/* shells stay private', () => {
  it('no Clarity, no OG/Twitter meta, noindex, fallback and confirming markup present', () => {
    const recipient = renderRecipientPage('x8k2p9');
    const manage = renderManagePage('x8k2p9');
    for (const html of [recipient, manage, renderMissingPage()]) {
      expect(html).not.toMatch(/clarity|og:|twitter:|googletagmanager|adsbygoogle/i);
      expect(html).toContain('noindex, nofollow');
    }
    expect(recipient).toContain('id="cap-fallback"');
    expect(recipient).toContain('id="cap-fallback-actions"');
    expect(manage).toContain('id="m-confirming"');
    expect(manage).toContain('id="m-recheck"');
    expect(manage).toContain('mailto:contact@countelle.com');
  });
});

describe('New Year card tap-to-edit mapping', () => {
  const state = { ...buildCardPreset('fresh', 'en'), to: 'Sam', wishes: Array(7).fill('wish') };

  it('maps header areas', () => {
    expect(posterFieldAt(state, 540, 200)).toBe('title');
    expect(posterFieldAt(state, 300, 520)).toBe('to');
    expect(posterFieldAt(state, 800, 520)).toBe('subtitle');
    expect(posterFieldAt({ ...state, to: '' }, 300, 520)).toBe('subtitle');
  });

  it('maps wish cards (7 filled → block starts at y=592, 82px pitch)', () => {
    expect(posterFieldAt(state, 540, 600)).toBe('wish-0');
    expect(posterFieldAt(state, 540, 592 + 3 * 82 + 30)).toBe('wish-3');
    expect(posterFieldAt(state, 540, 592 + 6 * 82 + 30)).toBe('wish-6');
  });

  it('skips empty wishes so a tap opens the visible card', () => {
    const sparse = { ...state, wishes: ['', 'b', '', '', '', '', ''] };
    expect(posterFieldAt(sparse, 540, 870)).toBe('wish-1');
    expect(posterFieldAt({ ...state, wishes: Array(7).fill('') }, 540, 870)).toBe('wish-0');
  });

  it('maps badges and signature', () => {
    expect(posterFieldAt(state, 200, 1220)).toBe('badge-0');
    expect(posterFieldAt(state, 540, 1220)).toBe('badge-1');
    expect(posterFieldAt(state, 900, 1220)).toBe('badge-2');
    expect(posterFieldAt(state, 540, 1380)).toBe('from');
  });
});

describe('FR/ES privacy section 7 parity', () => {
  const pages = ['src/pages/fr/confidentialite/index.astro', 'src/pages/es/privacidad/index.astro'];
  it('covers D1, one-way hashes, deletion date, local storage, Creem, 9,99, 14 days, contact, English terms', () => {
    for (const f of pages) {
      const src = readFileSync(f, 'utf8');
      for (const needle of ['D1', '2027', 'localStorage', 'Creem', '9,99', '14', 'contact@countelle.com', '/terms/', '7.']) {
        expect(src, `${f} → ${needle}`).toContain(needle);
      }
      expect(src).not.toMatch(/Merchant of Record/i);
    }
  });
});
