/**
 * Test helper: a stand-in 2D context that accepts every drawing call and
 * counts them, so tests can run a game's render() in jsdom (which has no
 * canvas) and catch exceptions or NaN coordinates.
 */
export function fakeCtx(): CanvasRenderingContext2D & { calls: number; bad: string[] } {
  const gradient = { addColorStop: () => undefined };
  const target: Record<string, unknown> = { calls: 0, bad: [] };
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(obj, key) {
      if (key in obj) return obj[key as string];
      if (key === 'measureText') return (s: string) => ({ width: s.length * 7 });
      if (typeof key === 'string' && /Gradient|Pattern$/.test(key)) return () => gradient;
      if (key === 'getLineDash') return () => [];
      return (...args: unknown[]) => {
        (obj.calls as number)++;
        if (args.some((a) => typeof a === 'number' && !Number.isFinite(a))) (obj.bad as string[]).push(String(key));
      };
    },
    set(obj, key, value) {
      obj[key as string] = value;
      return true;
    },
  };
  return new Proxy(target, handler) as unknown as CanvasRenderingContext2D & { calls: number; bad: string[] };
}
