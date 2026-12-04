import { defineConfig } from '@playwright/test';

const slowMo = process.env.SLOW_MO ? Number(process.env.SLOW_MO) : 0;

if (!Number.isFinite(slowMo) || slowMo < 0) {
  throw new Error('SLOW_MO must be a non-negative number of milliseconds.');
}

export default defineConfig({
  testDir: '.\\tests\\specs',
  reporter: [['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    launchOptions: { slowMo },
  },
});
