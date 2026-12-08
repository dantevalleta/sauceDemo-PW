import type { Page, Response } from '@playwright/test';
import { test } from './instantiator';

// Runs a named test step and logs its start and outcome.
export async function reportStep<T>(
  label: string,
  action: () => Promise<T>,
): Promise<T> {
  return test.step(label, async () => {
    console.info(`[STEP] ${label}`);

    try {
      const result = await action();
      console.info(`[PASS] ${label}`);
      return result;
    } catch (error) {
      console.error(`[FAIL] ${label}: ${String(error)}`);
      throw error;
    }
  });
}

// Captures backend-facing response statuses and returns a cleanup action that logs and annotates them.
export function watchBackendStatuses(page: Page): () => void {
  const statuses: string[] = [];
  const onResponse = (response: Response) => {
    const request = response.request();
    const resourceType = request.resourceType();

    if (
      resourceType === 'xhr' ||
      resourceType === 'fetch' ||
      request.isNavigationRequest()
    ) {
      statuses.push(`${request.method()} ${response.url()} -> HTTP ${response.status()}`);
    }
  };

  page.on('response', onResponse);

  return () => {
    page.off('response', onResponse);

    if (statuses.length === 0) {
      const message = '[BE STATUS] No login-related backend response was observed.';
      console.info(message);
      test.info().annotations.push({ type: 'backend-status', description: message });
      return;
    }

    for (const status of statuses) {
      const message = `[BE STATUS] ${status}`;
      console.info(message);
      test.info().annotations.push({ type: 'backend-status', description: message });
    }
  };
}
