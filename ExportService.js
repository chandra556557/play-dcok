const fs = require('fs').promises;
const path = require('path');

class ExportService {
  constructor() {
    this.exportFormats = new Map();
    this.exportDestinations = new Map();
    this.initializeDefaultFormats();
    this.initializeDefaultDestinations();
  }

  initializeDefaultFormats() {
    // File format handlers
    this.exportFormats.set('file', {
      export: async (code, options) => {
        const { filePath, language } = options;
        const extension = this.getFileExtension(language);
        const fullPath = filePath.endsWith(`.${extension}`) ? filePath : `${filePath}.${extension}`;
        
        await fs.writeFile(fullPath, code, 'utf8');
        return { success: true, path: fullPath };
      }
    });

    this.exportFormats.set('zip', {
      export: async (code, options) => {
        // For now, just save as file - could be extended with zip library
        return await this.exportFormats.get('file').export(code, options);
      }
    });

    this.exportFormats.set('clipboard', {
      export: async (code, options) => {
        // In a real implementation, this would copy to clipboard
        // For now, just return the code
        return { success: true, code, message: 'Code ready for clipboard' };
      }
    });
  }

  initializeDefaultDestinations() {
    // Local file system
    this.exportDestinations.set('local', {
      save: async (code, options) => {
        const { directory = './generated-tests', filename, language } = options;
        
        // Ensure directory exists
        await fs.mkdir(directory, { recursive: true });
        
        const extension = this.getFileExtension(language);
        const fullPath = path.join(directory, `${filename}.${extension}`);
        
        await fs.writeFile(fullPath, code, 'utf8');
        return { success: true, path: fullPath };
      }
    });

    // Project integration
    this.exportDestinations.set('project', {
      save: async (code, options) => {
        const { projectPath, testDirectory = 'tests', filename, language } = options;
        
        const testDir = path.join(projectPath, testDirectory);
        await fs.mkdir(testDir, { recursive: true });
        
        const extension = this.getFileExtension(language);
        const fullPath = path.join(testDir, `${filename}.${extension}`);
        
        await fs.writeFile(fullPath, code, 'utf8');
        
        // Also create/update package.json or requirements if needed
        await this.updateProjectDependencies(projectPath, language);
        
        return { success: true, path: fullPath };
      }
    });

    // Git repository
    this.exportDestinations.set('git', {
      save: async (code, options) => {
        // First save locally
        const localResult = await this.exportDestinations.get('project').save(code, options);
        
        // In a real implementation, this would commit and push to git
        return { 
          ...localResult, 
          git: { committed: false, message: 'Git integration not implemented' }
        };
      }
    });
  }

  async exportCode(code, options = {}) {
    const {
      format = 'file',
      destination = 'local',
      language = 'javascript',
      filename = 'generated-test',
      ...otherOptions
    } = options;

    try {
      // Validate inputs
      if (!code || typeof code !== 'string') {
        throw new Error('Code must be a non-empty string');
      }

      if (!this.exportFormats.has(format)) {
        throw new Error(`Unsupported export format: ${format}`);
      }

      if (!this.exportDestinations.has(destination)) {
        throw new Error(`Unsupported export destination: ${destination}`);
      }

      // Prepare export options
      const exportOptions = {
        language,
        filename,
        ...otherOptions
      };

      // Export using specified format and destination
      const formatHandler = this.exportFormats.get(format);
      const destinationHandler = this.exportDestinations.get(destination);

      let result;
      
      if (format === 'file' || format === 'zip') {
        // Direct file export
        result = await destinationHandler.save(code, exportOptions);
      } else {
        // Other formats (clipboard, etc.)
        result = await formatHandler.export(code, exportOptions);
      }

      return {
        success: true,
        format,
        destination,
        language,
        ...result,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        error: error.message,
        format,
        destination,
        language,
        timestamp: new Date().toISOString()
      };
    }
  }

  async exportMultipleFiles(codeFiles, options = {}) {
    const results = [];
    
    for (const codeFile of codeFiles) {
      const { code, filename, language, ...fileOptions } = codeFile;
      const exportOptions = {
        ...options,
        filename,
        language,
        ...fileOptions
      };
      
      const result = await this.exportCode(code, exportOptions);
      results.push(result);
    }
    
    return {
      success: results.every(r => r.success),
      results,
      total: results.length,
      successful: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length
    };
  }

  getFileExtension(language) {
    const extensions = {
      javascript: 'js',
      typescript: 'ts',
      python: 'py',
      java: 'java',
      csharp: 'cs',
      go: 'go',
      ruby: 'rb',
      php: 'php'
    };
    return extensions[language] || 'txt';
  }

  async updateProjectDependencies(projectPath, language) {
    try {
      switch (language) {
        case 'javascript':
        case 'typescript':
          await this.updatePackageJson(projectPath);
          break;
        case 'python':
          await this.updateRequirementsTxt(projectPath);
          break;
        case 'java':
          await this.updatePomXml(projectPath);
          break;
        case 'csharp':
          await this.updateCsproj(projectPath);
          break;
      }
    } catch (error) {
      console.warn(`Failed to update project dependencies for ${language}:`, error.message);
    }
  }

  async updatePackageJson(projectPath) {
    const packageJsonPath = path.join(projectPath, 'package.json');
    
    try {
      const packageJson = JSON.parse(await fs.readFile(packageJsonPath, 'utf8'));
      
      // Add Playwright dependencies if not present
      if (!packageJson.devDependencies) {
        packageJson.devDependencies = {};
      }
      
      if (!packageJson.devDependencies['@playwright/test']) {
        packageJson.devDependencies['@playwright/test'] = '^1.40.0';
      }
      
      if (!packageJson.scripts) {
        packageJson.scripts = {};
      }
      
      if (!packageJson.scripts['test:playwright']) {
        packageJson.scripts['test:playwright'] = 'playwright test';
      }
      
      await fs.writeFile(packageJsonPath, JSON.stringify(packageJson, null, 2), 'utf8');
    } catch (error) {
      // Create basic package.json if it doesn't exist
      const basicPackageJson = {
        name: 'playwright-tests',
        version: '1.0.0',
        scripts: {
          'test:playwright': 'playwright test'
        },
        devDependencies: {
          '@playwright/test': '^1.40.0'
        }
      };
      
      await fs.writeFile(packageJsonPath, JSON.stringify(basicPackageJson, null, 2), 'utf8');
    }
  }

  async updateRequirementsTxt(projectPath) {
    const requirementsPath = path.join(projectPath, 'requirements.txt');
    
    try {
      let requirements = '';
      try {
        requirements = await fs.readFile(requirementsPath, 'utf8');
      } catch (error) {
        // File doesn't exist, start with empty string
      }
      
      if (!requirements.includes('playwright')) {
        requirements += requirements ? '\n' : '';
        requirements += 'playwright>=1.40.0\n';
        requirements += 'pytest>=7.0.0\n';
        requirements += 'pytest-playwright>=0.4.0\n';
        
        await fs.writeFile(requirementsPath, requirements, 'utf8');
      }
    } catch (error) {
      console.warn('Failed to update requirements.txt:', error.message);
    }
  }

  async updatePomXml(projectPath) {
    // Basic Maven pom.xml update - in a real implementation, this would parse XML
    const pomPath = path.join(projectPath, 'pom.xml');
    console.log(`Java project detected. Please ensure Playwright Java dependencies are added to ${pomPath}`);
  }

  async updateCsproj(projectPath) {
    // Basic .csproj update - in a real implementation, this would parse XML
    const csprojFiles = await fs.readdir(projectPath);
    const csprojFile = csprojFiles.find(file => file.endsWith('.csproj'));
    
    if (csprojFile) {
      console.log(`C# project detected. Please ensure Playwright .NET dependencies are added to ${csprojFile}`);
    }
  }

  // Utility methods
  getSupportedFormats() {
    return Array.from(this.exportFormats.keys());
  }

  getSupportedDestinations() {
    return Array.from(this.exportDestinations.keys());
  }

  getSupportedLanguages() {
    return ['javascript', 'typescript', 'python', 'java', 'csharp', 'go', 'ruby', 'php'];
  }

  addCustomFormat(name, handler) {
    this.exportFormats.set(name, handler);
  }

  addCustomDestination(name, handler) {
    this.exportDestinations.set(name, handler);
  }

  removeFormat(name) {
    return this.exportFormats.delete(name);
  }

  removeDestination(name) {
    return this.exportDestinations.delete(name);
  }

  // Method to generate export metadata
  generateExportMetadata(options) {
    return {
      exportId: `export_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
      options,
      version: '1.0.0'
    };
  }

  // Method to validate export options
  validateExportOptions(options) {
    const errors = [];
    
    if (!options.language) {
      errors.push('Language is required');
    } else if (!this.getSupportedLanguages().includes(options.language)) {
      errors.push(`Unsupported language: ${options.language}`);
    }
    
    if (options.format && !this.exportFormats.has(options.format)) {
      errors.push(`Unsupported format: ${options.format}`);
    }
    
    if (options.destination && !this.exportDestinations.has(options.destination)) {
      errors.push(`Unsupported destination: ${options.destination}`);
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
}

module.exports = ExportService;