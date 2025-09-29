class TemplateEngine {
  constructor() {
    this.templates = new Map();
    this.initializeDefaultTemplates();
  }

  initializeDefaultTemplates() {
    // JavaScript/TypeScript template
    this.templates.set('javascript', {
      imports: `const { test, expect } = require('@playwright/test');`,
      testStructure: `
test('{{testName}}', async ({ page }) => {
  {{testBody}}
});`,
      actions: {
        navigate: `  await page.goto('{{url}}');`,
        click: `  await page.locator('{{selector}}').click();`,
        fill: `  await page.locator('{{selector}}').fill('{{value}}');`,
        select: `  await page.locator('{{selector}}').selectOption('{{value}}');`,
        check: `  await page.locator('{{selector}}').check();`,
        uncheck: `  await page.locator('{{selector}}').uncheck();`,
        hover: `  await page.locator('{{selector}}').hover();`,
        press: `  await page.locator('{{selector}}').press('{{key}}');`,
        wait: `  await page.waitForTimeout({{duration}});`,
        waitForSelector: `  await page.waitForSelector('{{selector}}');`,
        screenshot: `  await page.screenshot({ path: '{{path}}' });`
      }
    });

    this.templates.set('typescript', {
      imports: `import { test, expect } from '@playwright/test';`,
      testStructure: `
test('{{testName}}', async ({ page }) => {
  {{testBody}}
});`,
      actions: {
        navigate: `  await page.goto('{{url}}');`,
        click: `  await page.locator('{{selector}}').click();`,
        fill: `  await page.locator('{{selector}}').fill('{{value}}');`,
        select: `  await page.locator('{{selector}}').selectOption('{{value}}');`,
        check: `  await page.locator('{{selector}}').check();`,
        uncheck: `  await page.locator('{{selector}}').uncheck();`,
        hover: `  await page.locator('{{selector}}').hover();`,
        press: `  await page.locator('{{selector}}').press('{{key}}');`,
        wait: `  await page.waitForTimeout({{duration}});`,
        waitForSelector: `  await page.waitForSelector('{{selector}}');`,
        screenshot: `  await page.screenshot({ path: '{{path}}' });`
      }
    });

    // Python template
    this.templates.set('python', {
      imports: `import pytest
from playwright.sync_api import Page, expect`,
      testStructure: `
def test_{{testName}}(page: Page):
{{testBody}}`,
      actions: {
        navigate: `    page.goto("{{url}}")`,
        click: `    page.locator("{{selector}}").click()`,
        fill: `    page.locator("{{selector}}").fill("{{value}}")`,
        select: `    page.locator("{{selector}}").select_option("{{value}}")`,
        check: `    page.locator("{{selector}}").check()`,
        uncheck: `    page.locator("{{selector}}").uncheck()`,
        hover: `    page.locator("{{selector}}").hover()`,
        press: `    page.locator("{{selector}}").press("{{key}}")`,
        wait: `    page.wait_for_timeout({{duration}})`,
        waitForSelector: `    page.wait_for_selector("{{selector}}")`,
        screenshot: `    page.screenshot(path="{{path}}")`
      }
    });

    // Java template
    this.templates.set('java', {
      imports: `import com.microsoft.playwright.*;
import com.microsoft.playwright.options.*;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import org.junit.jupiter.api.*;`,
      testStructure: `
@Test
void {{testName}}() {
    try (Playwright playwright = Playwright.create()) {
        Browser browser = playwright.chromium().launch();
        BrowserContext context = browser.newContext();
        Page page = context.newPage();
        
{{testBody}}
        
        browser.close();
    }
}`,
      actions: {
        navigate: `        page.navigate("{{url}}");`,
        click: `        page.locator("{{selector}}").click();`,
        fill: `        page.locator("{{selector}}").fill("{{value}}");`,
        select: `        page.locator("{{selector}}").selectOption("{{value}}");`,
        check: `        page.locator("{{selector}}").check();`,
        uncheck: `        page.locator("{{selector}}").uncheck();`,
        hover: `        page.locator("{{selector}}").hover();`,
        press: `        page.locator("{{selector}}").press("{{key}}");`,
        wait: `        page.waitForTimeout({{duration}});`,
        waitForSelector: `        page.waitForSelector("{{selector}}");`,
        screenshot: `        page.screenshot(new Page.ScreenshotOptions().setPath(Paths.get("{{path}}")));`
      }
    });

    // C# template
    this.templates.set('csharp', {
      imports: `using Microsoft.Playwright;
using Microsoft.Playwright.NUnit;
using NUnit.Framework;`,
      testStructure: `
[Test]
public async Task {{testName}}()
{
    using var playwright = await Playwright.CreateAsync();
    await using var browser = await playwright.Chromium.LaunchAsync();
    var context = await browser.NewContextAsync();
    var page = await context.NewPageAsync();
    
{{testBody}}
}`,
      actions: {
        navigate: `    await page.GotoAsync("{{url}}");`,
        click: `    await page.Locator("{{selector}}").ClickAsync();`,
        fill: `    await page.Locator("{{selector}}").FillAsync("{{value}}");`,
        select: `    await page.Locator("{{selector}}").SelectOptionAsync("{{value}}");`,
        check: `    await page.Locator("{{selector}}").CheckAsync();`,
        uncheck: `    await page.Locator("{{selector}}").UncheckAsync();`,
        hover: `    await page.Locator("{{selector}}").HoverAsync();`,
        press: `    await page.Locator("{{selector}}").PressAsync("{{key}}");`,
        wait: `    await page.WaitForTimeoutAsync({{duration}});`,
        waitForSelector: `    await page.WaitForSelectorAsync("{{selector}}");`,
        screenshot: `    await page.ScreenshotAsync(new() { Path = "{{path}}" });`
      }
    });
  }

  hasTemplate(language) {
    return this.templates.has(language);
  }

  getTemplate(language) {
    return this.templates.get(language);
  }

  getAllTemplates() {
    return Array.from(this.templates.keys());
  }

  addCustomTemplate(name, template) {
    this.templates.set(name, template);
    return true;
  }

  removeTemplate(name) {
    return this.templates.delete(name);
  }

  generateCode(language, testData) {
    const template = this.templates.get(language);
    if (!template) {
      throw new Error(`Template for language '${language}' not found`);
    }

    const { testName = 'generated_test', actions = [], url = '' } = testData;
    
    // Generate action code
    const actionCode = actions.map(action => {
      return this.generateActionCode(action, template);
    }).filter(code => code).join('\n');

    // Generate test body
    const testBody = actionCode || '    // No actions recorded';

    // Generate complete test
    let testCode = template.testStructure
      .replace('{{testName}}', this.sanitizeTestName(testName))
      .replace('{{testBody}}', testBody);

    // Add imports
    const fullCode = template.imports + '\n' + testCode;

    return fullCode;
  }

  generateActionCode(action, template) {
    const actionTemplate = template.actions[action.type];
    if (!actionTemplate) {
      return `  // Unsupported action: ${action.type}`;
    }

    let code = actionTemplate;
    
    // Replace placeholders
    if (action.selector) {
      code = code.replace(/\{\{selector\}\}/g, action.selector);
    }
    if (action.value !== undefined) {
      code = code.replace(/\{\{value\}\}/g, action.value);
    }
    if (action.url) {
      code = code.replace(/\{\{url\}\}/g, action.url);
    }
    if (action.key) {
      code = code.replace(/\{\{key\}\}/g, action.key);
    }
    if (action.duration) {
      code = code.replace(/\{\{duration\}\}/g, action.duration);
    }
    if (action.path) {
      code = code.replace(/\{\{path\}\}/g, action.path);
    }

    return code;
  }

  sanitizeTestName(testName) {
    // Remove special characters and spaces, convert to camelCase
    return testName
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .replace(/\s+/g, '_')
      .replace(/^[^a-zA-Z]/, 'test_')
      .toLowerCase();
  }

  // Utility method to validate template structure
  validateTemplate(template) {
    const requiredFields = ['imports', 'testStructure', 'actions'];
    return requiredFields.every(field => template.hasOwnProperty(field));
  }

  // Method to get language-specific file extension
  getFileExtension(language) {
    const extensions = {
      javascript: 'js',
      typescript: 'ts',
      python: 'py',
      java: 'java',
      csharp: 'cs'
    };
    return extensions[language] || 'txt';
  }

  // Method to get language-specific test framework info
  getTestFrameworkInfo(language) {
    const frameworks = {
      javascript: { name: 'Playwright Test', runner: 'npx playwright test' },
      typescript: { name: 'Playwright Test', runner: 'npx playwright test' },
      python: { name: 'Playwright Python', runner: 'pytest' },
      java: { name: 'Playwright Java', runner: 'mvn test' },
      csharp: { name: 'Playwright .NET', runner: 'dotnet test' }
    };
    return frameworks[language] || { name: 'Unknown', runner: 'unknown' };
  }
}

module.exports = TemplateEngine;