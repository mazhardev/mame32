/// <reference types="vite/client" />

/** Every game's long description by id, for search (src/build/gameSummary.ts). */
declare module 'virtual:game-descriptions' {
  const descriptions: Record<string, string>;
  export default descriptions;
}
