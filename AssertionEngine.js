class AssertionEngine {
  constructor() {
    this.assertionTypes = {
      visibility: 'toBeVisible',
      text: 'toHaveText',
      value: 'toHaveValue',
      attribute: 'toHaveAttribute',
      count: 'toHaveCount',
      url: 'toHaveURL',
      title: 'toHaveTitle'
    };
  }

  generateAssertionCode(action, language = 'javascript') {
    const assertions = this.generateAssertions(action);
    return this.formatAssertions(assertions, language);
  }

  generateAssertions(action) {
    const assertions = [];

    switch (action.type) {
      case 'click':
        assertions.push({
          type: 'visibility',
          selector: action.selector,
          description: 'Element should be visible before clicking'
        });
        break;

      case 'fill':
        assertions.push({
          type: 'visibility',
          selector: action.selector,
          description: 'Input should be visible before filling'
        });
        if (action.value) {
          assertions.push({
            type: 'value',
            selector: action.selector,
            expected: action.value,
            description: `Input should have value "${action.value}"`
          });
        }
        break;

      case 'select':
        assertions.push({
          type: 'visibility',
          selector: action.selector,
          description: 'Select element should be visible'
        });
        if (action.value) {
          assertions.push({
            type: 'value',
            selector: action.selector,
            expected: action.value,
            description: `Select should have value "${action.value}"`
          });
        }
        break;

      case 'navigate':
        if (action.url) {
          assertions.push({
            type: 'url',
            expected: action.url,
            description: `Page should navigate to "${action.url}"`
          });
        }
        break;

      case 'check':
      case 'uncheck':
        assertions.push({
          type: 'visibility',
          selector: action.selector,
          description: 'Checkbox should be visible'
        });
        assertions.push({
          type: 'checked',
          selector: action.selector,
          expected: action.type === 'check',
          description: `Checkbox should be ${action.type === 'check' ? 'checked' : 'unchecked'}`
        });
        break;

      default:
        // Generic visibility assertion
        if (action.selector) {
          assertions.push({
            type: 'visibility',
            selector: action.selector,
            description: 'Element should be visible'
          });
        }
    }

    return assertions;
  }

  formatAssertions(assertions, language) {
    switch (language) {
      case 'javascript':
      case 'typescript':
        return this.formatJavaScriptAssertions(assertions);
      case 'python':
        return this.formatPythonAssertions(assertions);
      case 'java':
        return this.formatJavaAssertions(assertions);
      case 'csharp':
        return this.formatCSharpAssertions(assertions);
      default:
        return this.formatJavaScriptAssertions(assertions);
    }
  }

  formatJavaScriptAssertions(assertions) {
    return assertions.map(assertion => {
      switch (assertion.type) {
        case 'visibility':
          return `  await expect(page.locator('${assertion.selector}')).toBeVisible();`;
        case 'text':
          return `  await expect(page.locator('${assertion.selector}')).toHaveText('${assertion.expected}');`;
        case 'value':
          return `  await expect(page.locator('${assertion.selector}')).toHaveValue('${assertion.expected}');`;
        case 'attribute':
          return `  await expect(page.locator('${assertion.selector}')).toHaveAttribute('${assertion.attribute}', '${assertion.expected}');`;
        case 'count':
          return `  await expect(page.locator('${assertion.selector}')).toHaveCount(${assertion.expected});`;
        case 'url':
          return `  await expect(page).toHaveURL('${assertion.expected}');`;
        case 'title':
          return `  await expect(page).toHaveTitle('${assertion.expected}');`;
        case 'checked':
          return assertion.expected 
            ? `  await expect(page.locator('${assertion.selector}')).toBeChecked();`
            : `  await expect(page.locator('${assertion.selector}')).not.toBeChecked();`;
        default:
          return `  // ${assertion.description}`;
      }
    }).join('\n');
  }

  formatPythonAssertions(assertions) {
    return assertions.map(assertion => {
      switch (assertion.type) {
        case 'visibility':
          return `    expect(page.locator("${assertion.selector}")).to_be_visible()`;
        case 'text':
          return `    expect(page.locator("${assertion.selector}")).to_have_text("${assertion.expected}")`;
        case 'value':
          return `    expect(page.locator("${assertion.selector}")).to_have_value("${assertion.expected}")`;
        case 'attribute':
          return `    expect(page.locator("${assertion.selector}")).to_have_attribute("${assertion.attribute}", "${assertion.expected}")`;
        case 'count':
          return `    expect(page.locator("${assertion.selector}")).to_have_count(${assertion.expected})`;
        case 'url':
          return `    expect(page).to_have_url("${assertion.expected}")`;
        case 'title':
          return `    expect(page).to_have_title("${assertion.expected}")`;
        case 'checked':
          return assertion.expected 
            ? `    expect(page.locator("${assertion.selector}")).to_be_checked()`
            : `    expect(page.locator("${assertion.selector}")).not_to_be_checked()`;
        default:
          return `    # ${assertion.description}`;
      }
    }).join('\n');
  }

  formatJavaAssertions(assertions) {
    return assertions.map(assertion => {
      switch (assertion.type) {
        case 'visibility':
          return `        assertThat(page.locator("${assertion.selector}")).isVisible();`;
        case 'text':
          return `        assertThat(page.locator("${assertion.selector}")).hasText("${assertion.expected}");`;
        case 'value':
          return `        assertThat(page.locator("${assertion.selector}")).hasValue("${assertion.expected}");`;
        case 'attribute':
          return `        assertThat(page.locator("${assertion.selector}")).hasAttribute("${assertion.attribute}", "${assertion.expected}");`;
        case 'count':
          return `        assertThat(page.locator("${assertion.selector}")).hasCount(${assertion.expected});`;
        case 'url':
          return `        assertThat(page).hasURL("${assertion.expected}");`;
        case 'title':
          return `        assertThat(page).hasTitle("${assertion.expected}");`;
        case 'checked':
          return assertion.expected 
            ? `        assertThat(page.locator("${assertion.selector}")).isChecked();`
            : `        assertThat(page.locator("${assertion.selector}")).not().isChecked();`;
        default:
          return `        // ${assertion.description}`;
      }
    }).join('\n');
  }

  formatCSharpAssertions(assertions) {
    return assertions.map(assertion => {
      switch (assertion.type) {
        case 'visibility':
          return `            await Expect(page.Locator("${assertion.selector}")).ToBeVisibleAsync();`;
        case 'text':
          return `            await Expect(page.Locator("${assertion.selector}")).ToHaveTextAsync("${assertion.expected}");`;
        case 'value':
          return `            await Expect(page.Locator("${assertion.selector}")).ToHaveValueAsync("${assertion.expected}");`;
        case 'attribute':
          return `            await Expect(page.Locator("${assertion.selector}")).ToHaveAttributeAsync("${assertion.attribute}", "${assertion.expected}");`;
        case 'count':
          return `            await Expect(page.Locator("${assertion.selector}")).ToHaveCountAsync(${assertion.expected});`;
        case 'url':
          return `            await Expect(page).ToHaveURLAsync("${assertion.expected}");`;
        case 'title':
          return `            await Expect(page).ToHaveTitleAsync("${assertion.expected}");`;
        case 'checked':
          return assertion.expected 
            ? `            await Expect(page.Locator("${assertion.selector}")).ToBeCheckedAsync();`
            : `            await Expect(page.Locator("${assertion.selector}")).Not.ToBeCheckedAsync();`;
        default:
          return `            // ${assertion.description}`;
      }
    }).join('\n');
  }
}

module.exports = AssertionEngine;