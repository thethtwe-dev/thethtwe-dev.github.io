import type * as EngineModule from './engine';

type Engine = typeof EngineModule;

let engine: Promise<Engine> | undefined;

/** Load the pdf-lib engine chunk once; a failed load (e.g. offline) can be retried. */
export function loadEngine(): Promise<Engine> {
  engine ??= import('./engine').catch(() => {
    engine = undefined;
    throw new Error('The PDF engine could not be loaded. Check your connection and try again.');
  });
  return engine;
}
