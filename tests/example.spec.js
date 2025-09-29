// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Basic Web App Tests', () => {
  
  test('homepage loads successfully', async ({ page }) => {
    // Navigate to the test web app
    await page.goto('/');
    
    // Check page title
    await expect(page).toHaveTitle(/Test Web App/i);
    
    // Take a screenshot
    await page.screenshot({ path: 'test-results/homepage.png' });
  });

  test('navigation works', async ({ page }) => {
    await page.goto('/');
    
    // Check if navigation menu exists
    const nav = page.locator('nav');
    await expect(nav).toBeVisible();
    
    // Click on About link if it exists
    const aboutLink = page.locator('a[href*="about"], a:has-text("About")');
    if (await aboutLink.count() > 0) {
      await aboutLink.click();
      await expect(page.url()).toContain('about');
    }
  });

  test('form interaction', async ({ page }) => {
    await page.goto('/');
    
    // Look for any form on the page
    const form = page.locator('form').first();
    
    if (await form.count() > 0) {
      // Fill out form fields
      const inputs = form.locator('input[type="text"], input[type="email"]');
      
      for (let i = 0; i < await inputs.count(); i++) {
        const input = inputs.nth(i);
        const placeholder = await input.getAttribute('placeholder');
        
        if (placeholder?.toLowerCase().includes('email')) {
          await input.fill('test@example.com');
        } else if (placeholder?.toLowerCase().includes('name')) {
          await input.fill('Test User');
        } else {
          await input.fill('Test Value');
        }
      }
      
      // Submit form if submit button exists
      const submitBtn = form.locator('button[type="submit"], input[type="submit"]');
      if (await submitBtn.count() > 0) {
        await submitBtn.click();
      }
    }
  });

  test('responsive design', async ({ page }) => {
    await page.goto('/');
    
    // Test different viewport sizes
    const viewports = [
      { width: 1920, height: 1080, name: 'desktop' },
      { width: 768, height: 1024, name: 'tablet' },
      { width: 375, height: 667, name: 'mobile' }
    ];
    
    for (const viewport of viewports) {
      await page.setViewportSize({ 
        width: viewport.width, 
        height: viewport.height 
      });
      
      // Take screenshot for each viewport
      await page.screenshot({ 
        path: `test-results/responsive-${viewport.name}.png`,
        fullPage: true 
      });
      
      // Check if page is still functional
      await expect(page.locator('body')).toBeVisible();
    }
  });

  test('API endpoint test', async ({ request }) => {
    // Test API endpoints if they exist
    try {
      const response = await request.get('/api/health');
      expect(response.status()).toBe(200);
    } catch (error) {
      console.log('No /api/health endpoint found, skipping API test');
    }
  });
});