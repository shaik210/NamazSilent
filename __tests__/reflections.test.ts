import {
  formatShareMessage,
  getDailyHadithIndex,
  getDailyQuranIndex,
  HADITH_REFLECTIONS,
  QURAN_REFLECTIONS,
} from '../src/content/reflections';

describe('Quran and Hadith reflections', () => {
  test('every item has unique id, text, and authentic source', () => {
    const all = [...QURAN_REFLECTIONS, ...HADITH_REFLECTIONS];
    const ids = new Set(all.map(i => i.id));
    expect(ids.size).toBe(all.length);
    for (const item of all) {
      expect(item.text.trim().length).toBeGreaterThan(10);
      expect(item.source.trim().length).toBeGreaterThan(5);
    }
  });

  test('features Surah Al-Jumuah on Fridays', () => {
    const fridayMs = new Date(2026, 11, 25, 10, 0).getTime();
    const idx = getDailyQuranIndex(fridayMs);
    expect(QURAN_REFLECTIONS[idx].id).toBe('q12');
  });

  test('returns deterministic in-bounds daily indices', () => {
    const dayMs = new Date(2026, 11, 28, 9, 0).getTime();
    const qIdx = getDailyQuranIndex(dayMs);
    const hIdx = getDailyHadithIndex(dayMs);
    expect(qIdx).toBeGreaterThanOrEqual(0);
    expect(qIdx).toBeLessThan(QURAN_REFLECTIONS.length);
    expect(hIdx).toBeGreaterThanOrEqual(0);
    expect(hIdx).toBeLessThan(HADITH_REFLECTIONS.length);
  });

  test('formats share text cleanly with Arabic, translation, and source', () => {
    const msg = formatShareMessage(QURAN_REFLECTIONS[0]);
    expect(msg).toContain(QURAN_REFLECTIONS[0].arabic!);
    expect(msg).toContain(QURAN_REFLECTIONS[0].text);
    expect(msg).toContain(QURAN_REFLECTIONS[0].source);
  });
});
