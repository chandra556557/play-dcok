// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Remote Browser Connection Tests', () => {
  
  test('verify remote browser connection', async ({ page, browserName }) => {
    console.log(`Running on ${browserName} via remote browser`);
    
    // Navigate to a simple page
    await page.goto('/');
    
    // Get browser context info
    const userAgent = await page.evaluate(() => navigator.userAgent);
    console.log('User Agent:', userAgent);
    
    // Verify we can interact with the page
    await expect(page.locator('body')).toBeVisible();
    
    // Take screenshot to prove remote execution
    await page.screenshot({ 
      path: `test-results/remote-${browserName}-execution.png` 
    });
  });

  test('multiple browser tabs', async ({ browser }) => {
    // Create multiple contexts (like incognito windows)
    const context1 = await browser.newContext();
    const context2 = await browser.newContext();
    
    const page1 = await context1.newPage();
    const page2 = await context2.newPage();
    
    // Navigate to different pages
    await page1.goto('/');
    await page2.goto('/');
    
    // Verify both pages loaded
    await expect(page1.locator('body')).toBeVisible();
    await expect(page2.locator('body')).toBeVisible();
    
    // Close contexts
    await context1.close();
    await context2.close();
  });

  test('browser capabilities test', async ({ page }) => {
    await page.goto('/');
    
    // Test JavaScript execution
    const jsResult = await page.evaluate(() => {
      return {
        timestamp: Date.now(),
        url: window.location.href,
        title: document.title,
        cookies: document.cookie,
        localStorage: Object.keys(localStorage).length,
        sessionStorage: Object.keys(sessionStorage).length
      };
    });
    
    console.log('Browser capabilities:', jsResult);
    expect(jsResult.timestamp).toBeGreaterThan(0);
    
    // Test console interaction
    const consoleMessages = [];
    page.on('console', msg => consoleMessages.push(msg.text()));
    
    await page.evaluate(() => {
      console.log('Test message from remote browser');
      console.warn('Test warning from remote browser');
      console.error('Test error from remote browser');
    });
    
    // Wait a moment for console messages to be captured
    await page.waitForTimeout(1000);
    
    expect(consoleMessages.length).toBeGreaterThan(0);
    console.log('Captured console messages:', consoleMessages);
  });

  test('network interception', async ({ page }) => {
    // Monitor network requests
    const requests = [];
    const responses = [];
    
    page.on('request', request => {
      requests.push({
        url: request.url(),
        method: request.method(),
        headers: request.headers()
      });
    });
    
    page.on('response', response => {
      responses.push({
        url: response.url(),
        status: response.status(),
        statusText: response.statusText()
      });
    });
    
    await page.goto('/');
    
    // Wait for network activity to settle
    await page.waitForLoadState('networkidle');
    
    console.log(`Captured ${requests.length} requests and ${responses.length} responses`);
    
    // Verify we captured some network activity
    expect(requests.length).toBeGreaterThan(0);
    expect(responses.length).toBeGreaterThan(0);
    
    // Log some network details
    console.log('First request:', requests[0]);
    console.log('First response:', responses[0]);
  });
});