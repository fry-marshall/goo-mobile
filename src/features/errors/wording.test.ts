import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';

const SRC = join(__dirname, '..', '..');

// Generated client and test fixtures are not app texts.
const SKIPPED = [/^api\/generated\//, /^test\//, /\.test\.tsx?$/];

const FORBIDDEN: { word: string; pattern: RegExp }[] = [
  { word: 'OTP', pattern: /\bOTP\b/ },
  { word: 'KYC', pattern: /\bKYC\b/ },
  { word: 'reversement', pattern: /reversements?/i },
  { word: 'commission', pattern: /commissions?/i },
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

type AppText = { file: string; text: string };

// Every string literal, template text and JSX text of the app's own code.
function appTexts(): AppText[] {
  const texts: AppText[] = [];
  for (const path of sourceFiles(SRC)) {
    const file = relative(SRC, path).split('\\').join('/');
    if (SKIPPED.some((pattern) => pattern.test(file))) continue;
    const source = ts.createSourceFile(file, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest);
    const visit = (node: ts.Node) => {
      if (
        ts.isStringLiteral(node) ||
        ts.isNoSubstitutionTemplateLiteral(node) ||
        ts.isTemplateHead(node) ||
        ts.isTemplateMiddle(node) ||
        ts.isTemplateTail(node)
      ) {
        texts.push({ file, text: node.text });
      } else if (ts.isJsxText(node) && node.text.trim()) {
        texts.push({ file, text: node.text.trim() });
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return texts;
}

describe('Common rules — wording', () => {
  const texts = appTexts();

  it('reads the texts the app shows', () => {
    const all = texts.map(({ text }) => text);

    expect(all).toContain('Pas de connexion');
    expect(all).toContain('Réessayer');
    expect(all).toContain('Fermer');
  });

  it('never shows "OTP", "reversement", "commission" nor "KYC" in the app texts (D-016)', () => {
    const found = texts.flatMap(({ file, text }) =>
      FORBIDDEN.filter(({ pattern }) => pattern.test(text)).map(
        ({ word }) => `${file}: "${word}" in "${text}"`,
      ),
    );

    expect(found).toEqual([]);
  });
});
