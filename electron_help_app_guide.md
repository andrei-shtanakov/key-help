# Electron Help App Development Guide

A comprehensive guide for creating a help and reference application using Electron with Markdown file support and tabbed interface.

## Project Structure

```
keys-help/
├── package.json
├── main.js                 # Main Electron process
├── preload.js             # Preload script for security
├── renderer/
│   ├── index.html         # Main page
│   ├── style.css          # Styles
│   └── script.js          # UI logic
└── docs/                  # Markdown files directory
    ├── guide1.md
    ├── guide2.md
    └── ...
```

## Key Technologies

### Markdown Rendering
- **`marked`** - Fast and reliable Markdown parser
- **`highlight.js`** - Syntax highlighting for code blocks
- **`DOMPurify`** - HTML sanitization for security

### User Interface
- Native web technologies (HTML/CSS/JS), or
- Framework like Vue.js/React for complex logic

## Architecture Decisions

### 1. File Loading
```javascript
// In main.js configure file system access
app.whenReady().then(() => {
  // Allow reading files from docs folder
  // Pass file list to renderer process
});
```

### 2. Tab Management
- Create TabManager component for dynamic tab creation/removal
- Lazy loading of content (load only when tab is activated)
- Cache processed HTML

### 3. Markdown Processing
```javascript
// Processing example
import { marked } from 'marked';
import hljs from 'highlight.js';

marked.setOptions({
  highlight: (code, lang) => {
    return hljs.highlightAuto(code, [lang]).value;
  }
});
```

## UX Recommendations

### Tab Interface
- Tab closing capability (except first tab)
- Drag & drop for reordering
- Context menu (close, close others)
- Active tab indication

### Navigation
- Content search (Ctrl+F)
- Table of contents with anchor links
- "Back to top" button
- Browse history

### Display
- Responsive content width
- Adjustable font size
- Dark/light theme
- Smooth scrolling

## Security

```javascript
// In preload.js
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  readMarkdownFile: (filename) => ipcRenderer.invoke('read-md-file', filename),
  getFileList: () => ipcRenderer.invoke('get-file-list')
});
```

## Performance Optimization

- **Virtualization** for large documents
- **Debouncing** search functionality
- **Memoization** of processed Markdown
- **Indexing** content for fast search

## Essential Packages

```json
{
  "dependencies": {
    "electron": "^latest",
    "marked": "^4.x",
    "highlight.js": "^11.x",
    "dompurify": "^3.x"
  },
  "devDependencies": {
    "electron-builder": "^latest"
  }
}
```

## Implementation Example

### Basic Main Process Setup
```javascript
// main.js
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs').promises;

let mainWindow;

app.whenReady().then(() => {
  createWindow();
  setupIPCHandlers();
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadFile('renderer/index.html');
}

function setupIPCHandlers() {
  ipcMain.handle('get-file-list', async () => {
    const docsPath = path.join(__dirname, 'docs');
    const files = await fs.readdir(docsPath);
    return files.filter(file => file.endsWith('.md'));
  });

  ipcMain.handle('read-md-file', async (event, filename) => {
    const filePath = path.join(__dirname, 'docs', filename);
    return await fs.readFile(filePath, 'utf-8');
  });
}
```

### Basic Renderer Setup
```html
<!-- renderer/index.html -->
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Help Application</title>
    <link rel="stylesheet" href="style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/styles/default.min.css">
</head>
<body>
    <div id="app">
        <div class="tab-container">
            <div class="tab-list" id="tabList"></div>
        </div>
        <div class="content-container">
            <div class="content" id="content"></div>
        </div>
    </div>
    
    <script src="https://cdnjs.cloudflare.com/ajax/libs/marked/4.3.0/marked.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/highlight.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/dompurify/3.0.3/purify.min.js"></script>
    <script src="script.js"></script>
</body>
</html>
```

### Basic CSS Structure
```css
/* renderer/style.css */
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    height: 100vh;
    display: flex;
    flex-direction: column;
}

.tab-container {
    background: #f5f5f5;
    border-bottom: 1px solid #ddd;
    padding: 0 10px;
}

.tab-list {
    display: flex;
    gap: 2px;
}

.tab {
    padding: 8px 16px;
    background: #e0e0e0;
    border: 1px solid #ccc;
    border-bottom: none;
    cursor: pointer;
    border-radius: 4px 4px 0 0;
    user-select: none;
}

.tab.active {
    background: white;
    border-bottom: 1px solid white;
}

.content-container {
    flex: 1;
    overflow: auto;
    padding: 20px;
}

.content {
    max-width: 800px;
    margin: 0 auto;
    line-height: 1.6;
}

/* Markdown styles */
.content h1, .content h2, .content h3 {
    margin-top: 1.5em;
    margin-bottom: 0.5em;
}

.content p {
    margin-bottom: 1em;
}

.content pre {
    background: #f8f8f8;
    padding: 1em;
    border-radius: 4px;
    overflow-x: auto;
}

.content code {
    background: #f0f0f0;
    padding: 2px 4px;
    border-radius: 2px;
    font-family: 'Consolas', 'Monaco', monospace;
}
```

## Future Development Phases

### Phase 1: Core Functionality
- Basic tab management
- Markdown rendering
- File loading system

### Phase 2: Enhanced UX
- **Full-text search** with result highlighting
- **Bookmarks** for favorite sections
- **Export functionality** (PDF, HTML)
- **Auto-update** file change detection

### Phase 3: Advanced Features
- **Plugin system** for extensibility
- **Custom themes** and styling
- **Split-screen view** for multiple documents
- **Offline documentation** packaging

### Phase 4: Collaboration
- **Shared bookmarks** and notes
- **Team documentation** features
- **Version control** integration
- **Comment system** for team feedback

## Best Practices

### Code Organization
- Separate concerns (UI, data, business logic)
- Use modern ES6+ features
- Implement proper error handling
- Write unit tests for core functionality

### User Experience
- Provide keyboard shortcuts for common actions
- Implement responsive design for different screen sizes
- Add loading indicators for file operations
- Include comprehensive help documentation

### Performance
- Implement virtual scrolling for large documents
- Use web workers for heavy processing
- Cache frequently accessed content
- Optimize bundle size with tree shaking

## Conclusion

This architecture provides a solid foundation for a professional help application. Start with the core functionality and gradually add advanced features based on user feedback and requirements.

The modular approach allows for easy maintenance and feature expansion while keeping the codebase organized and scalable.
