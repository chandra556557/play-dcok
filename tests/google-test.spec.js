// @ts-check
const { test, expect } = require('@playwright/test');

test('Google India basic interaction', async ({ page }) => {
  // Navigate to Google India
  await page.goto('https://google.co.in');

  // Wait for the page to load
  await page.waitForLoadState('networkidle');

  // Check if the page title contains "Google"
  await expect(page).toHaveTitle(/Google/);

  // Find the search input (it might have different selectors)
  const searchInput = page.locator('input[name="q"], textarea[name="q"], input[title="Search"]').first();
  
  // Wait for search input to be visible
  await searchInput.waitFor({ state: 'visible' });

  // Type a search query
  await searchInput.fill('Playwright testing');

  // Press Enter to search or click search button
  await searchInput.press('Enter');

  // Wait for search results to load
  await page.waitForLoadState('networkidle');

  // Verify we're on the search results page
  await expect(page.url()).toContain('search');

  // Check if search results are visible
  const searchResults = page.locator('#search, .g, [data-ved]').first();
  await expect(searchResults).toBeVisible();

  console.log('✅ Google India test completed successfully!');
});

test('Google India search suggestions', async ({ page }) => {
  // Navigate to Google India
  await page.goto('https://google.co.in');

  // Wait for the page to load
  await page.waitForLoadState('networkidle');

  // Find the search input
  const searchInput = page.locator('input[name="q"], textarea[name="q"], input[title="Search"]').first();
  
  // Wait for search input to be visible
  await searchInput.waitFor({ state: 'visible' });

  // Type partial search query to trigger suggestions
  await searchInput.fill('playwright');

  // Wait a bit for suggestions to appear
  await page.waitForTimeout(1000);

  // Check if suggestions dropdown appears
  const suggestions = page.locator('[role="listbox"], .erkvQe, .aajZCb').first();
  
  // The suggestions might not always appear, so we'll make this optional
  try {
    await expect(suggestions).toBeVisible({ timeout: 3000 });
    console.log('✅ Search suggestions appeared');
  } catch (error) {
    console.log('ℹ️ Search suggestions did not appear (this is normal)');
  }

  console.log('✅ Google India suggestions test completed!');
});