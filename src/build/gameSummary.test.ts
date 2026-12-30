import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { readDescription, stripGameDetails } from './gameSummary';
import { FULL_GAME_REGISTRY } from '@/games/fullRegistry';
import { GAME_REGISTRY, loadGameDetails } from '@/games/registry';

const gamesDir = resolve(__dirname, '../games');
const definitionFiles = readdirSync(gamesDir)
  .map((dir) => join(gamesDir, dir, 'definition.ts'))
  .filter((file) => existsSync(file));

const parseErrors = (code: string) =>
  (
    ts.createSourceFile(
      'd.ts',
      code,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TS,
    ) as unknown as {
      parseDiagnostics: unknown[];
    }
  ).parseDiagnostics.length;

describe('stripGameDetails', () => {
  it('removes the long text and keeps everything else', () => {
    const code = `export const game = defineGame({
  id: 'x',
  title: 'X',
  full: 'Long text.',
  controls: { touch: ['Tap'] },
  short: 'Short.',
  instructions: { objective: 'Win', howToPlay: ['Play'] },
  load: () => import('./Game'),
});`;
    const out = stripGameDetails(code);
    expect(out).not.toMatch(/full:|controls:|instructions:/);
    expect(out).toContain("short: 'Short.'");
    expect(out).toContain("load: () => import('./Game')");
    expect(parseErrors(out)).toBe(0);
  });

  it('handles a detail field written last, with or without a trailing comma', () => {
    for (const tail of ['', ',']) {
      const code = `const g = { id: 'x', title: 'X', component: c, instructions${tail} };`;
      const out = stripGameDetails(code);
      expect(out).not.toContain('instructions');
      expect(parseErrors(out)).toBe(0);
    }
  });

  it.each(definitionFiles)('leaves valid code without detail fields: %s', (file) => {
    const out = stripGameDetails(readFileSync(file, 'utf8'), file);
    expect(parseErrors(out)).toBe(0);
    const body = out.replace(/^import .*$/gm, '');
    expect(body).not.toMatch(/\b(full|fullDescription|controls|instructions)\s*[:,}]/);
  });
});

describe('game descriptions for search', () => {
  it('reads every game description exactly as the definition gives it', () => {
    const read = new Map(
      definitionFiles
        .map((file) => readDescription(readFileSync(file, 'utf8'), file))
        .filter(Boolean) as [string, string][],
    );
    for (const game of FULL_GAME_REGISTRY)
      expect(read.get(game.id), game.id).toBe(game.fullDescription);
  });
});

describe('game registry', () => {
  it('lists the same games as the full definitions, without their long text', () => {
    expect(GAME_REGISTRY.map((g) => g.id)).toEqual(FULL_GAME_REGISTRY.map((g) => g.id));
    for (const game of GAME_REGISTRY) {
      const g = game as Record<string, unknown>;
      expect(g.instructions, game.id).toBeUndefined();
      expect(g.controls, game.id).toBeUndefined();
      expect(g.fullDescription, game.id).toBeUndefined();
      expect(game.shortDescription.length, game.id).toBeGreaterThan(0);
    }
  });

  it('keeps everything else of each game', () => {
    const full = new Map(FULL_GAME_REGISTRY.map((g) => [g.id, g]));
    for (const game of GAME_REGISTRY) {
      const {
        fullDescription: _f,
        controls: _c,
        instructions: _i,
        component: _x,
        ...rest
      } = full.get(game.id)!;
      const { component: _y, ...summary } = game;
      expect(summary, game.id).toEqual(rest);
    }
  });

  it("loads a game's details on demand", async () => {
    for (const game of FULL_GAME_REGISTRY) {
      const details = await loadGameDetails(game.id);
      expect(details, game.id).toEqual({
        fullDescription: game.fullDescription,
        controls: game.controls,
        instructions: game.instructions,
      });
    }
    expect(await loadGameDetails('no-such-game')).toBeUndefined();
  });
});
