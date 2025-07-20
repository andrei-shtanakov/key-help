class KeysHelpApp {
    constructor() {
        this.tabs = new Map();
        this.activeTab = 'welcome';
        this.fileList = [];
        this.searchIndex = new Map();
        this.theme = localStorage.getItem('theme') || 'light';
        
        this.initializeApp();
    }

    async initializeApp() {
        this.setupEventListeners();
        this.applyTheme();
        await this.loadFileList();
        this.setupMarkdownRenderer();
    }

    setupEventListeners() {
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        document.getElementById('searchBtn').addEventListener('click', () => this.showSearch());
        document.getElementById('searchClose').addEventListener('click', () => this.hideSearch());
        document.getElementById('searchInput').addEventListener('input', (e) => this.handleSearch(e.target.value));
        document.getElementById('tabNew').addEventListener('click', () => this.newTab());
        
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));
        
        document.getElementById('searchOverlay').addEventListener('click', (e) => {
            if (e.target.id === 'searchOverlay') {
                this.hideSearch();
            }
        });
    }

    setupMarkdownRenderer() {
        if (typeof marked !== 'undefined') {
            marked.setOptions({
                highlight: function(code, lang) {
                    if (typeof hljs !== 'undefined' && lang && hljs.getLanguage(lang)) {
                        try {
                            return hljs.highlight(code, { language: lang }).value;
                        } catch (err) {
                            console.error('Highlight error:', err);
                        }
                    }
                    return code;
                },
                breaks: true,
                gfm: true
            });
        }
    }

    async loadFileList() {
        try {
            const files = await window.electronAPI.getFileList();
            this.fileList = files;
            this.renderFileList();
            
            for (const file of files) {
                const content = await window.electronAPI.readMarkdownFile(file);
                this.searchIndex.set(file, content);
            }
        } catch (error) {
            console.error('Error loading file list:', error);
            this.showError('Failed to load file list');
        }
    }

    renderFileList() {
        const fileListElement = document.getElementById('fileList');
        
        if (this.fileList.length === 0) {
            fileListElement.innerHTML = '<div class="loading">No documentation files found</div>';
            return;
        }

        const listHTML = this.fileList.map(file => `
            <div class="file-item" data-file="${file}" onclick="app.openFile('${file}')">
                ${this.formatFileName(file)}
            </div>
        `).join('');

        fileListElement.innerHTML = listHTML;
    }

    formatFileName(filename) {
        return filename.replace(/\.md$/, '').replace(/_/g, ' ');
    }

    async openFile(filename) {
        try {
            const content = await window.electronAPI.readMarkdownFile(filename);
            const tabId = this.createTab(filename);
            this.setTabContent(tabId, content);
            this.switchTab(tabId);
            
            const fileItems = document.querySelectorAll('.file-item');
            fileItems.forEach(item => item.classList.remove('active'));
            document.querySelector(`[data-file="${filename}"]`).classList.add('active');
        } catch (error) {
            console.error('Error opening file:', error);
            this.showError(`Failed to open ${filename}`);
        }
    }

    createTab(filename) {
        const tabId = `tab-${Date.now()}`;
        const tabTitle = this.formatFileName(filename);
        
        this.tabs.set(tabId, {
            filename,
            title: tabTitle,
            content: ''
        });

        const tabElement = document.createElement('div');
        tabElement.className = 'tab';
        tabElement.dataset.tabId = tabId;
        tabElement.innerHTML = `
            <span class="tab-title">${tabTitle}</span>
            <button class="tab-close" onclick="app.closeTab('${tabId}')">&times;</button>
        `;
        
        tabElement.addEventListener('click', (e) => {
            if (!e.target.classList.contains('tab-close')) {
                this.switchTab(tabId);
            }
        });

        document.getElementById('tabList').appendChild(tabElement);
        return tabId;
    }

    setTabContent(tabId, content) {
        const tab = this.tabs.get(tabId);
        if (tab) {
            tab.content = content;
        }
    }

    switchTab(tabId) {
        const tabs = document.querySelectorAll('.tab');
        tabs.forEach(tab => tab.classList.remove('active'));
        
        const targetTab = document.querySelector(`[data-tab-id="${tabId}"]`);
        if (targetTab) {
            targetTab.classList.add('active');
        }

        this.activeTab = tabId;
        this.renderContent(tabId);
    }

    renderContent(tabId) {
        const contentElement = document.getElementById('content');
        
        if (tabId === 'welcome') {
            contentElement.innerHTML = `
                <div class="welcome-message">
                    <h1>Welcome to Keys Help</h1>
                    <p>Select a documentation file from the sidebar to get started.</p>
                    <p>Use the tabs above to open multiple documents simultaneously.</p>
                </div>
            `;
            return;
        }

        const tab = this.tabs.get(tabId);
        if (tab && tab.content) {
            let html = tab.content;
            
            if (typeof marked !== 'undefined') {
                html = marked.parse(tab.content);
            }
            
            if (typeof DOMPurify !== 'undefined') {
                html = DOMPurify.sanitize(html);
            }
            
            contentElement.innerHTML = html;
            
            if (typeof hljs !== 'undefined') {
                hljs.highlightAll();
            }
        }
    }

    closeTab(tabId) {
        if (this.tabs.size <= 1) return;
        
        this.tabs.delete(tabId);
        const tabElement = document.querySelector(`[data-tab-id="${tabId}"]`);
        if (tabElement) {
            tabElement.remove();
        }

        if (this.activeTab === tabId) {
            const remainingTabs = Array.from(this.tabs.keys());
            if (remainingTabs.length > 0) {
                this.switchTab(remainingTabs[0]);
            } else {
                this.switchTab('welcome');
            }
        }
    }

    newTab() {
        this.switchTab('welcome');
    }

    toggleTheme() {
        this.theme = this.theme === 'light' ? 'dark' : 'light';
        this.applyTheme();
        localStorage.setItem('theme', this.theme);
    }

    applyTheme() {
        document.documentElement.setAttribute('data-theme', this.theme);
        const themeToggle = document.getElementById('themeToggle');
        themeToggle.textContent = this.theme === 'light' ? '🌙' : '☀️';
    }

    showSearch() {
        document.getElementById('searchOverlay').classList.add('active');
        document.getElementById('searchInput').focus();
    }

    hideSearch() {
        document.getElementById('searchOverlay').classList.remove('active');
        document.getElementById('searchInput').value = '';
        document.getElementById('searchResults').innerHTML = '';
    }

    handleSearch(query) {
        const resultsElement = document.getElementById('searchResults');
        
        if (query.length < 2) {
            resultsElement.innerHTML = '';
            return;
        }

        const results = this.searchContent(query);
        this.renderSearchResults(results);
    }

    searchContent(query) {
        const results = [];
        const queryLower = query.toLowerCase();

        for (const [filename, content] of this.searchIndex) {
            const lines = content.split('\n');
            const matches = [];

            lines.forEach((line, index) => {
                if (line.toLowerCase().includes(queryLower)) {
                    matches.push({
                        line: index + 1,
                        text: line.trim(),
                        context: this.getContext(lines, index)
                    });
                }
            });

            if (matches.length > 0) {
                results.push({
                    filename,
                    matches: matches.slice(0, 5)
                });
            }
        }

        return results;
    }

    getContext(lines, index) {
        const start = Math.max(0, index - 1);
        const end = Math.min(lines.length, index + 2);
        return lines.slice(start, end).join(' ').trim();
    }

    renderSearchResults(results) {
        const resultsElement = document.getElementById('searchResults');
        
        if (results.length === 0) {
            resultsElement.innerHTML = '<div class="search-result">No results found</div>';
            return;
        }

        const resultsHTML = results.map(result => `
            <div class="search-result" onclick="app.openFileFromSearch('${result.filename}')">
                <div class="search-result-title">${this.formatFileName(result.filename)}</div>
                ${result.matches.map(match => `
                    <div class="search-result-snippet">
                        Line ${match.line}: ${this.highlightMatch(match.text, document.getElementById('searchInput').value)}
                    </div>
                `).join('')}
            </div>
        `).join('');

        resultsElement.innerHTML = resultsHTML;
    }

    highlightMatch(text, query) {
        const regex = new RegExp(`(${query})`, 'gi');
        return text.replace(regex, '<mark>$1</mark>');
    }

    async openFileFromSearch(filename) {
        this.hideSearch();
        await this.openFile(filename);
    }

    handleKeyboard(e) {
        if (e.ctrlKey || e.metaKey) {
            switch (e.key) {
                case 'f':
                    e.preventDefault();
                    this.showSearch();
                    break;
                case 't':
                    e.preventDefault();
                    this.newTab();
                    break;
                case 'w':
                    e.preventDefault();
                    if (this.activeTab !== 'welcome') {
                        this.closeTab(this.activeTab);
                    }
                    break;
            }
        }
        
        if (e.key === 'Escape') {
            this.hideSearch();
        }
    }

    showError(message) {
        console.error(message);
        const contentElement = document.getElementById('content');
        contentElement.innerHTML = `
            <div class="error-message">
                <h2>Error</h2>
                <p>${message}</p>
            </div>
        `;
    }
}

let app;

document.addEventListener('DOMContentLoaded', () => {
    app = new KeysHelpApp();
});