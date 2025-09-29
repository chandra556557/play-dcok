import { test, expect } from '@playwright/test';

test('Interactive Google India Recording', async ({ page }) => {
  // Navigate to Google India
  await page.goto('https://google.co.in');
  
  // Wait for page to load
  await page.waitForLoadState('networkidle');
  
  // This will pause the test and open Playwright Inspector
  // You can then interact with the page and see generated code
  await page.pause();
  
  // After you resume, add your recorded actions here
  // The Inspector will show you the code to copy
  
  console.log('Recording session ready - interact with the page in the Inspector!');
});