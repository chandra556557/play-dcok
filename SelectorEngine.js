class SelectorEngine {
  constructor() {
    this.config = {
      preferTestId: true,
      preferRole: true,
      preferText: true,
      maxTextLength: 50,
      includeXPath: false
    };
  }

  configure(options) {
    this.config = { ...this.config, ...options };
  }

  async generateSelector(element, options = {}) {
    const strategies = [
      () => this.getTestIdSelector(element),
      () => this.getIdSelector(element),
      () => this.getRoleSelector(element),
      () => this.getTextSelector(element),
      () => this.getPlaceholderSelector(element),
      () => this.getNameSelector(element),
      () => this.getCssSelector(element)
    ];

    for (const strategy of strategies) {
      const selector = strategy();
      if (selector) {
        return selector;
      }
    }

    return this.getFallbackSelector(element);
  }

  getTestIdSelector(element) {
    if (element.testId) {
      return `[data-testid="${element.testId}"]`;
    }
    if (element.attributes && element.attributes['data-testid']) {
      return `[data-testid="${element.attributes['data-testid']}"]`;
    }
    return null;
  }

  getIdSelector(element) {
    if (element.id) {
      return `#${element.id}`;
    }
    if (element.attributes && element.attributes.id) {
      return `#${element.attributes.id}`;
    }
    return null;
  }

  getRoleSelector(element) {
    if (element.role) {
      return `[role="${element.role}"]`;
    }
    if (element.attributes && element.attributes.role) {
      return `[role="${element.attributes.role}"]`;
    }
    return null;
  }

  getTextSelector(element) {
    if (element.text && element.text.length <= this.config.maxTextLength) {
      return `text="${element.text}"`;
    }
    if (element.innerText && element.innerText.length <= this.config.maxTextLength) {
      return `text="${element.innerText}"`;
    }
    return null;
  }

  getPlaceholderSelector(element) {
    if (element.placeholder) {
      return `[placeholder="${element.placeholder}"]`;
    }
    if (element.attributes && element.attributes.placeholder) {
      return `[placeholder="${element.attributes.placeholder}"]`;
    }
    return null;
  }

  getNameSelector(element) {
    if (element.name) {
      return `[name="${element.name}"]`;
    }
    if (element.attributes && element.attributes.name) {
      return `[name="${element.attributes.name}"]`;
    }
    return null;
  }

  getCssSelector(element) {
    if (element.tagName) {
      let selector = element.tagName.toLowerCase();
      
      if (element.className) {
        const classes = element.className.split(' ').filter(c => c.trim());
        if (classes.length > 0) {
          selector += '.' + classes.join('.');
        }
      }
      
      return selector;
    }
    return null;
  }

  getFallbackSelector(element) {
    // Return a generic selector as fallback
    if (element.tagName) {
      return element.tagName.toLowerCase();
    }
    return '*';
  }

  // Utility method to validate selectors
  validateSelector(selector) {
    try {
      // Basic validation - in a real implementation, you'd test against DOM
      return selector && selector.length > 0;
    } catch (error) {
      return false;
    }
  }
}

module.exports = SelectorEngine;