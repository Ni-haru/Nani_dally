import { translations } from '@/i18n';
import { directionOf, languageFromDevice, languages } from '@/i18n/languages';

type Tree = { [key: string]: string | string[] | Tree };

function flatten(tree: Tree, prefix = ''): Record<string, string> {
  return Object.fromEntries(
    Object.entries(tree).flatMap(([key, value]) => {
      const path = `${prefix}${key}`;
      if (typeof value === 'string') return [[path, value]];
      if (Array.isArray(value)) return value.map((item, index) => [`${path}.${index}`, item]);
      return Object.entries(flatten(value, `${path}.`));
    }),
  );
}

const english = flatten(translations.en);
const placeholders = (text: string) => (text.match(/{{\w+}}/g) ?? []).sort();

describe.each(languages)('%s', (language) => {
  const texts = flatten(translations[language]);

  it('has every text, none empty', () => {
    expect(Object.keys(texts).sort()).toEqual(Object.keys(english).sort());
    expect(Object.entries(texts).filter(([, text]) => !text.trim())).toEqual([]);
  });

  it('keeps the same placeholders', () => {
    for (const [key, text] of Object.entries(texts)) {
      expect([key, placeholders(text)]).toEqual([key, placeholders(english[key])]);
    }
  });

  it('is written in its own script', () => {
    const latin = Object.entries(texts).filter(([, text]) =>
      /[a-z]/i.test(text.replace(/{{\w+}}/g, '')),
    );
    if (directionOf(language) === 'rtl') expect(latin).toEqual([]);
    else expect(latin.length).toBeGreaterThan(0);
  });
});

it('Darija is not a copy of Standard Arabic', () => {
  const standard = flatten(translations.ar);
  const sentences = Object.entries(flatten(translations.ary)).filter(
    ([key]) => !key.startsWith('dates.'),
  );
  const copied = sentences.filter(([key, text]) => text === standard[key]);
  expect(copied.length / sentences.length).toBeLessThan(0.1);
});

it('guesses the first language from the phone', () => {
  expect(languageFromDevice({ languageCode: 'ar', regionCode: 'MA' })).toBe('ary');
  expect(languageFromDevice({ languageCode: 'ar', regionCode: 'EG' })).toBe('ar');
  expect(languageFromDevice({ languageCode: 'fr', regionCode: 'MA' })).toBe('fr');
  expect(languageFromDevice({ languageCode: 'es', regionCode: 'ES' })).toBe('en');
  expect(languageFromDevice(undefined)).toBe('en');
});
