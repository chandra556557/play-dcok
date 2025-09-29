// Advanced Playwright testing patterns with Docker remote browsers
const { test, expect } = require('@playwright/test');

test.describe('Advanced Testing Patterns', () => {
  
  test('Multi-browser parallel execution', async ({ browserName, page }) => {
    console.log(`Running on ${browserName} browser`);
    
    await page.goto('/');
    
    // Browser-specific behavior testing
    const userAgent = await page.evaluate(() => navigator.userAgent);
    console.log(`User Agent (${browserName}):`, userAgent);
    
    // Verify browser capabilities
    const browserFeatures = await page.evaluate(() => {
      return {
        webGL: !!window.WebGLRenderingContext,
        localStorage: !!window.localStorage,
        sessionStorage: !!window.sessionStorage,
        indexedDB: !!window.indexedDB,
        serviceWorker: 'serviceWorker' in navigator,
        webWorker: !!window.Worker
      };
    });
    
    console.log(`${browserName} features:`, browserFeatures);
    
    // Basic feature expectations
    expect(browserFeatures.localStorage).toBe(true);
    expect(browserFeatures.sessionStorage).toBe(true);
    
    await page.screenshot({ 
      path: `test-results/browser-${browserName}-features.png`,
      fullPage: true 
    });
  });
  
  test('Network interception and mocking', async ({ page }) => {
    // Intercept and mock API calls
    await page.route('**/api/health', async route => {
      const json = {
        status: 'mocked',
        timestamp: new Date().toISOString(),
        message: 'This is a mocked response'
      };
      await route.fulfill({ json });
    });
    
    // Navigate and trigger the mocked API
    await page.goto('/');
    
    // Click API Health link to trigger the mocked endpoint
    await page.getByRole('link', { name: 'API Health' }).click();
    
    // Verify mocked response
    await expect(page.locator('body')).toContainText('mocked');
    await expect(page.locator('body')).toContainText('This is a mocked response');
  });
  
  test('File upload simulation', async ({ page }) => {
    await page.goto('/');
    
    // Create a mock file for upload testing
    const mockFile = {
      name: 'test-file.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('This is test file content')
    };
    
    // If the app has file upload (this is just an example pattern)
    // Note: Our test app doesn't have file upload, so this demonstrates the pattern
    
    // You would typically do:
    // const fileInput = page.locator('input[type="file"]');
    // await fileInput.setInputFiles(mockFile);
    
    console.log('File upload pattern demonstrated (no actual upload field in test app)');
  });
  
  test('Performance monitoring', async ({ page }) => {
    // Start measuring performance
    const startTime = Date.now();
    
    await page.goto('/');
    
    // Measure page load time
    const loadTime = Date.now() - startTime;
    console.log(`Page load time: ${loadTime}ms`);
    
    // Get performance metrics
    const performanceMetrics = await page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0];
      return {
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
        loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
        firstPaint: performance.getEntriesByName('first-paint')[0]?.startTime || 0,
        firstContentfulPaint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0
      };
    });
    
    console.log('Performance metrics:', performanceMetrics);
    
    // Assert performance expectations
    expect(loadTime).toBeLessThan(5000); // Should load in under 5 seconds
    expect(performanceMetrics.domContentLoaded).toBeGreaterThan(0);
  });
  
  test('Accessibility testing', async ({ page }) => {
    await page.goto('/');
    
    // Basic accessibility checks
    const accessibilityIssues = await page.evaluate(() => {
      const issues = [];
      
      // Check for missing alt attributes on images
      const images = document.querySelectorAll('img');
      images.forEach((img, index) => {
        if (!img.alt && !img.getAttribute('aria-label')) {
          issues.push(`Image ${index + 1} missing alt text`);
        }
      });
      
      // Check for form labels
      const inputs = document.querySelectorAll('input');
      inputs.forEach((input, index) => {
        const hasLabel = input.labels && input.labels.length > 0;
        const hasAriaLabel = input.getAttribute('aria-label');
        if (!hasLabel && !hasAriaLabel) {
          issues.push(`Input ${index + 1} missing label`);
        }
      });
      
      // Check for heading hierarchy
      const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
      if (headings.length === 0) {
        issues.push('No headings found on page');
      }
      
      return issues;
    });
    
    console.log('Accessibility issues found:', accessibilityIssues);
    
    // In a real scenario, you might want to fail if critical issues are found
    // expect(accessibilityIssues.length).toBe(0);
  });
  
  test('Cross-device testing simulation', async ({ page }) => {
    const devices = [
      { name: 'iPhone', width: 375, height: 667, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)' },
      { name: 'iPad', width: 768, height: 1024, userAgent: 'Mozilla/5.0 (iPad; CPU OS 14_0 like Mac OS X)' },
      { name: 'Desktop', width: 1920, height: 1080, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    ];
    
    for (const device of devices) {
      console.log(`Testing on ${device.name}...`);
      
      // Set viewport and user agent
      await page.setViewportSize({ width: device.width, height: device.height });
      await page.setExtraHTTPHeaders({ 'User-Agent': device.userAgent });
      
      await page.goto('/');
      
      // Test device-specific behavior
      const isResponsive = await page.evaluate(() => {
        const body = document.body;
        return {
          hasHorizontalScroll: body.scrollWidth > window.innerWidth,
          hasVerticalScroll: body.scrollHeight > window.innerHeight,
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight
        };
      });
      
      console.log(`${device.name} responsive check:`, isResponsive);
      
      // Take screenshot for each device
      await page.screenshot({ 
        path: `test-results/${device.name.toLowerCase()}-responsive.png`,
        fullPage: true 
      });
      
      // Ensure no horizontal scroll on mobile/tablet
      if (device.name !== 'Desktop') {
        expect(isResponsive.hasHorizontalScroll).toBe(false);
      }
    }
  });
  
  test('Database state testing (mock)', async ({ page }) => {
    // This demonstrates how you might test database state
    // In a real app, you'd have actual database operations
    
    await page.goto('/');
    
    // Mock database operations via API
    await page.route('**/api/contact', async (route, request) => {
      const postData = request.postDataJSON();
      
      // Simulate database save
      const mockDbResponse = {
        id: Math.floor(Math.random() * 1000),
        ...postData,
        createdAt: new Date().toISOString(),
        status: 'saved'
      };
      
      await route.fulfill({
        json: {
          message: 'Data saved to database',
          data: mockDbResponse
        }
      });
    });
    
    // Fill and submit form to trigger database operation
    await page.getByLabel('Name:').fill('DB Test User');
    await page.getByLabel('Email:').fill('db.test@example.com');
    await page.getByLabel('Message:').fill('Testing database interaction');
    await page.getByRole('button', { name: 'Send Message' }).click();
    
    // Verify database operation feedback
    await expect(page.locator('#message')).toContainText('Data saved to database');
  });
  
  test('Error handling and edge cases', async ({ page }) => {
    await page.goto('/');
    
    // Test form validation (empty submission)
    await page.getByRole('button', { name: 'Send Message' }).click();
    
    // Verify HTML5 validation kicks in
    const nameInput = page.getByLabel('Name:');
    const validationMessage = await nameInput.evaluate((input) => input.validationMessage);
    expect(validationMessage).toBeTruthy();
    
    // Test invalid email format
    await nameInput.fill('Test User');
    await page.getByLabel('Email:').fill('invalid-email');
    await page.getByRole('button', { name: 'Send Message' }).click();
    
    const emailInput = page.getByLabel('Email:');
    const emailValidationMessage = await emailInput.evaluate((input) => input.validationMessage);
    expect(emailValidationMessage).toBeTruthy();
    
    // Test network error simulation
    await page.route('**/api/contact', async route => {
      await route.abort('failed');
    });
    
    // Fill form correctly but trigger network error
    await page.getByLabel('Email:').fill('test@example.com');
    await page.getByLabel('Message:').fill('Test message');
    await page.getByRole('button', { name: 'Send Message' }).click();
    
    // Verify error handling
    await expect(page.locator('#message')).toContainText('Network error');
  });
});

/*
  Advanced Testing Patterns Demonstrated:
  
  1. **Multi-browser Testing**: Tests run across different browsers automatically
  2. **Network Interception**: Mock API responses and test error conditions
  3. **Performance Monitoring**: Measure load times and performance metrics
  4. **Accessibility Testing**: Basic a11y checks (use @axe-core/playwright for comprehensive testing)
  5. **Responsive Testing**: Test across different device viewports
  6. **Database State Testing**: Mock database operations and verify state
  7. **Error Handling**: Test validation, network errors, and edge cases
  8. **File Upload Simulation**: Pattern for testing file uploads
  
  To run these tests with remote browsers:
  
  docker compose exec playwright-app ./scripts/run-tests.sh run examples/advanced-testing.spec.js
  
  For browser-specific testing:
  
  docker compose exec playwright-app ./scripts/run-tests.sh run examples/advanced-testing.spec.js chromium
  docker compose exec playwright-app ./scripts/run-tests.sh run examples/advanced-testing.spec.js firefox
  docker compose exec playwright-app ./scripts/run-tests.sh run examples/advanced-testing.spec.js webkit
*/