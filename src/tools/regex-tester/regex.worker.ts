/**
 * Regex sandbox. Runs user patterns off the main thread so catastrophic backtracking can be
 * stopped by terminating this worker (see runner.ts). Loaded from 'self' (CSP worker-src).
 */
import { runRegex, type RunRequest, type RunResponse } from './logic/regex';

self.addEventListener('message', (event: MessageEvent<RunRequest>) => {
  let response: RunResponse;
  try {
    response = runRegex(event.data);
  } catch (error) {
    response = {
      ok: false,
      error: error instanceof Error ? error.message : 'Regex execution failed.',
    };
  }
  self.postMessage(response);
});
