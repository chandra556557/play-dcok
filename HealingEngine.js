class HealingEngine {
  constructor() {
    this.healingStrategies = new Map();
    this.healingHistory = new Map();
    this.initializeDefaultStrategies();
  }

  initializeDefaultStrategies() {
    // Strategy 1: Try alternative selector types
    this.healingStrategies.set('alternative_selectors', {
      priority: 1,
      heal: async (page, originalSelector, context) => {
        const alternatives = this.generateAlternativeSelectors(originalSelector, context);
        
        for (const altSelector of alternatives) {
          try {
            const element = await page.locator(altSelector).first();
            if (await element.isVisible()) {
              return {
                success: true,
                newSelector: altSelector,
                strategy: 'alternative_selectors',
                confidence: 0.8
              };
            }
          } catch (error) {
            continue;
          }
        }
        
        return { success: false };
      }
    });

    // Strategy 2: Fuzzy text matching
    this.healingStrategies.set('fuzzy_text', {
      priority: 2,
      heal: async (page, originalSelector, context) => {
        if (!context.text) return { success: false };
        
        try {
          // Try partial text match
          const partialTextSelector = `text=${context.text.substring(0, Math.min(context.text.length, 20))}`;
          const element = await page.locator(partialTextSelector).first();
          
          if (await element.isVisible()) {
            return {
              success: true,
              newSelector: partialTextSelector,
              strategy: 'fuzzy_text',
              confidence: 0.7
            };
          }
        } catch (error) {
          // Continue to next strategy
        }
        
        return { success: false };
      }
    });

    // Strategy 3: Structural healing (parent/sibling navigation)
    this.healingStrategies.set('structural', {
      priority: 3,
      heal: async (page, originalSelector, context) => {
        if (!context.parentSelector) return { success: false };
        
        try {
          // Try to find element within parent structure
          const structuralSelectors = [
            `${context.parentSelector} >> ${context.tagName}`,
            `${context.parentSelector} >> [role="${context.role}"]`,
            `${context.parentSelector} >> text="${context.text}"`
          ].filter(s => s.includes('>>'));
          
          for (const selector of structuralSelectors) {
            try {
              const element = await page.locator(selector).first();
              if (await element.isVisible()) {
                return {
                  success: true,
                  newSelector: selector,
                  strategy: 'structural',
                  confidence: 0.6
                };
              }
            } catch (error) {
              continue;
            }
          }
        } catch (error) {
          // Continue to next strategy
        }
        
        return { success: false };
      }
    });

    // Strategy 4: Position-based healing
    this.healingStrategies.set('position_based', {
      priority: 4,
      heal: async (page, originalSelector, context) => {
        if (!context.position) return { success: false };
        
        try {
          // Try to find element by position within similar elements
          const tagSelector = context.tagName;
          const elements = await page.locator(tagSelector).all();
          
          if (elements.length > context.position.index) {
            const targetElement = elements[context.position.index];
            if (await targetElement.isVisible()) {
              return {
                success: true,
                newSelector: `${tagSelector}:nth-child(${context.position.index + 1})`,
                strategy: 'position_based',
                confidence: 0.5
              };
            }
          }
        } catch (error) {
          // Continue to next strategy
        }
        
        return { success: false };
      }
    });
  }

  async healSelector(page, originalSelector, context = {}) {
    // Check if we've already healed this selector
    const historyKey = `${originalSelector}_${JSON.stringify(context)}`;
    if (this.healingHistory.has(historyKey)) {
      const previousResult = this.healingHistory.get(historyKey);
      if (previousResult.success) {
        return previousResult;
      }
    }

    // Try each healing strategy in priority order
    const strategies = Array.from(this.healingStrategies.entries())
      .sort((a, b) => a[1].priority - b[1].priority);

    for (const [strategyName, strategy] of strategies) {
      try {
        const result = await strategy.heal(page, originalSelector, context);
        
        if (result.success) {
          // Store successful healing in history
          this.healingHistory.set(historyKey, {
            ...result,
            originalSelector,
            timestamp: new Date().toISOString()
          });
          
          return result;
        }
      } catch (error) {
        console.warn(`Healing strategy '${strategyName}' failed:`, error.message);
        continue;
      }
    }

    // No healing strategy worked
    const failureResult = {
      success: false,
      originalSelector,
      error: 'All healing strategies failed'
    };
    
    this.healingHistory.set(historyKey, failureResult);
    return failureResult;
  }

  generateAlternativeSelectors(originalSelector, context) {
    const alternatives = [];
    
    // If original was data-testid, try other attributes
    if (originalSelector.includes('[data-testid=')) {
      const testId = originalSelector.match(/data-testid="([^"]+)"/)?.[1];
      if (testId) {
        alternatives.push(`[data-test="${testId}"]`);
        alternatives.push(`[data-cy="${testId}"]`);
        alternatives.push(`[id="${testId}"]`);
        alternatives.push(`[name="${testId}"]`);
      }
    }
    
    // If original was ID, try other attributes
    if (originalSelector.includes('#')) {
      const id = originalSelector.replace('#', '');
      alternatives.push(`[data-testid="${id}"]`);
      alternatives.push(`[name="${id}"]`);
      alternatives.push(`[class*="${id}"]`);
    }
    
    // If we have context information, generate more alternatives
    if (context.text) {
      alternatives.push(`text="${context.text}"`);
      alternatives.push(`text=${context.text}`);
      alternatives.push(`"${context.text}"`);
    }
    
    if (context.role) {
      alternatives.push(`[role="${context.role}"]`);
      if (context.text) {
        alternatives.push(`[role="${context.role}"] >> text="${context.text}"`);
      }
    }
    
    if (context.placeholder) {
      alternatives.push(`[placeholder="${context.placeholder}"]`);
    }
    
    if (context.ariaLabel) {
      alternatives.push(`[aria-label="${context.ariaLabel}"]`);
    }
    
    return alternatives;
  }

  async captureElementContext(page, selector) {
    try {
      const element = await page.locator(selector).first();
      
      const context = await element.evaluate((el) => {
        return {
          tagName: el.tagName.toLowerCase(),
          text: el.textContent?.trim() || '',
          id: el.id || '',
          className: el.className || '',
          role: el.getAttribute('role') || '',
          ariaLabel: el.getAttribute('aria-label') || '',
          placeholder: el.getAttribute('placeholder') || '',
          dataTestId: el.getAttribute('data-testid') || '',
          name: el.getAttribute('name') || '',
          type: el.getAttribute('type') || '',
          href: el.getAttribute('href') || '',
          src: el.getAttribute('src') || ''
        };
      });
      
      // Get parent context
      try {
        const parent = await element.locator('..').first();
        context.parentSelector = await this.generateSelectorForElement(page, parent);
      } catch (error) {
        context.parentSelector = null;
      }
      
      // Get position context
      try {
        const siblings = await page.locator(`${context.tagName}`).all();
        context.position = {
          index: siblings.findIndex(async (sibling) => {
            return await sibling.evaluate((el, targetEl) => el === targetEl, element);
          }),
          total: siblings.length
        };
      } catch (error) {
        context.position = null;
      }
      
      return context;
    } catch (error) {
      console.warn('Failed to capture element context:', error.message);
      return {};
    }
  }

  async generateSelectorForElement(page, element) {
    try {
      return await element.evaluate((el) => {
        // Try to generate a unique selector for the element
        if (el.id) return `#${el.id}`;
        if (el.getAttribute('data-testid')) return `[data-testid="${el.getAttribute('data-testid')}"]`;
        if (el.getAttribute('name')) return `[name="${el.getAttribute('name')}"]`;
        
        // Fallback to tag + class
        let selector = el.tagName.toLowerCase();
        if (el.className) {
          const classes = el.className.split(' ').filter(c => c.trim());
          if (classes.length > 0) {
            selector += '.' + classes[0];
          }
        }
        
        return selector;
      });
    } catch (error) {
      return null;
    }
  }

  getHealingHistory() {
    return Array.from(this.healingHistory.entries()).map(([key, value]) => ({
      key,
      ...value
    }));
  }

  clearHealingHistory() {
    this.healingHistory.clear();
  }

  addCustomHealingStrategy(name, strategy) {
    if (!strategy.heal || typeof strategy.heal !== 'function') {
      throw new Error('Healing strategy must have a heal function');
    }
    
    this.healingStrategies.set(name, {
      priority: strategy.priority || 10,
      heal: strategy.heal
    });
  }

  removeHealingStrategy(name) {
    return this.healingStrategies.delete(name);
  }

  getAvailableStrategies() {
    return Array.from(this.healingStrategies.keys());
  }

  // Method to test if a selector needs healing
  async needsHealing(page, selector) {
    try {
      const element = await page.locator(selector).first();
      return !(await element.isVisible());
    } catch (error) {
      return true; // If selector throws error, it needs healing
    }
  }

  // Method to validate healed selector
  async validateHealedSelector(page, selector, originalContext) {
    try {
      const element = await page.locator(selector).first();
      
      if (!(await element.isVisible())) {
        return { valid: false, reason: 'Element not visible' };
      }
      
      // If we have original context, validate it matches
      if (originalContext && originalContext.text) {
        const currentText = await element.textContent();
        if (!currentText?.includes(originalContext.text.substring(0, 10))) {
          return { valid: false, reason: 'Text content mismatch' };
        }
      }
      
      return { valid: true };
    } catch (error) {
      return { valid: false, reason: error.message };
    }
  }
}

module.exports = HealingEngine;