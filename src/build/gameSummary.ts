import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import type { Plugin } from 'vite';

/**
 * Text-heavy fields of a game definition. Only the game's own page needs
 * them, so the app's main bundle leaves them out (see src/games/registry.ts).
 */
export const DETAIL_FIELDS = new Set(['full', 'fullDescription', 'controls', 'instructions']);

/** The query that asks for a definition without its detail fields. */
export const SUMMARY_QUERY = 'summary';

const DEFINITION_FILE = /\/src\/games\/[^/]+\/definition\.ts$/;

function propertyName(prop: ts.ObjectLiteralElementLike): string | undefined {
  if (!ts.isPropertyAssignment(prop) && !ts.isShorthandPropertyAssignment(prop)) return undefined;
  const name = prop.name;
  if (ts.isIdentifier(name) || ts.isStringLiteral(name)) return name.text;
  return undefined;
}

/** A game spec: an object literal with a title and a component or loader. */
function isGameObject(node: ts.ObjectLiteralExpression): boolean {
  const names = new Set(node.properties.map(propertyName));
  return names.has('id') && names.has('title') && (names.has('load') || names.has('component'));
}

/**
 * Removes the detail fields from every game object literal in a definition
 * file and returns the new source. Text outside those properties is kept as
 * written, so line numbers of the rest stay close to the original.
 */
export function stripGameDetails(code: string, fileName = 'definition.ts'): string {
  const source = ts.createSourceFile(
    fileName,
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const cuts: [number, number][] = [];

  const visit = (node: ts.Node) => {
    if (ts.isObjectLiteralExpression(node) && isGameObject(node)) {
      const props = node.properties;
      props.forEach((prop, i) => {
        const name = propertyName(prop);
        if (!name || !DETAIL_FIELDS.has(name)) return;
        // Cut the property and the comma after it (or before it, for the last one).
        const start = prop.getFullStart();
        const next = props[i + 1];
        if (next) {
          cuts.push([start, next.getFullStart()]);
        } else if (props.hasTrailingComma) {
          cuts.push([start, code.indexOf(',', prop.end) + 1]);
        } else {
          const prev = props[i - 1];
          cuts.push([prev ? prev.end : start, prop.end]);
        }
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);

  if (!cuts.length) return code;
  cuts.sort((a, b) => b[0] - a[0]);
  let out = code;
  for (const [start, end] of cuts) out = out.slice(0, start) + out.slice(end);
  return out;
}

/** A string written as literals: 'a', `b` or 'a' + 'b'. Anything else gives undefined. */
function literalText(node: ts.Expression): string | undefined {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isParenthesizedExpression(node)) return literalText(node.expression);
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const left = literalText(node.left);
    const right = literalText(node.right);
    return left !== undefined && right !== undefined ? left + right : undefined;
  }
  return undefined;
}

/** The game id and long description written in a definition file, if both are literals. */
export function readDescription(
  code: string,
  fileName = 'definition.ts',
): [string, string] | undefined {
  const source = ts.createSourceFile(
    fileName,
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  let found: [string, string] | undefined;
  const visit = (node: ts.Node) => {
    if (found) return;
    if (ts.isObjectLiteralExpression(node) && isGameObject(node)) {
      let id: string | undefined;
      let text: string | undefined;
      for (const prop of node.properties) {
        if (!ts.isPropertyAssignment(prop)) continue;
        const name = propertyName(prop);
        if (name === 'id') id = literalText(prop.initializer);
        if (name === 'full' || name === 'fullDescription') text = literalText(prop.initializer);
      }
      if (id !== undefined && text !== undefined) found = [id, text];
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

export const SEARCH_TEXT_MODULE = 'virtual:game-descriptions';
const RESOLVED_SEARCH_TEXT = `\0${SEARCH_TEXT_MODULE}`;

/**
 * Serves `src/games/<id>/definition.ts?summary` with the detail fields
 * removed. The registry imports every definition this way, eagerly; the full
 * definition is a separate lazy chunk that only the game's page loads.
 */
export function gameSummaryPlugin(gamesDir: string): Plugin {
  return {
    name: 'gamesplayland:game-summary',
    enforce: 'pre',
    resolveId(id) {
      return id === SEARCH_TEXT_MODULE ? RESOLVED_SEARCH_TEXT : null;
    },
    /**
     * `virtual:game-descriptions`: every game's long description by id, for
     * search. The app imports it on demand, so it is a chunk of its own.
     */
    load(id) {
      if (id !== RESOLVED_SEARCH_TEXT) return null;
      const texts: Record<string, string> = {};
      for (const dir of fs.readdirSync(gamesDir)) {
        const file = path.join(gamesDir, dir, 'definition.ts');
        if (!fs.existsSync(file)) continue;
        this.addWatchFile(file);
        const entry = readDescription(fs.readFileSync(file, 'utf8'), file);
        if (entry) texts[entry[0]] = entry[1];
      }
      return `export default ${JSON.stringify(texts)};`;
    },
    transform(code, id) {
      const [file, query] = id.split('?');
      if (!query || !DEFINITION_FILE.test(file)) return null;
      if (!new URLSearchParams(query).has(SUMMARY_QUERY)) return null;
      return { code: stripGameDetails(code, file), map: null };
    },
  };
}
