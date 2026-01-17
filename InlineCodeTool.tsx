/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect, useRef } from 'react';

interface ToolProps {
    showToast: (msg: string, type?: 'info' | 'error') => void;
    insertHtml: (html: string) => void;
    closeModal: () => void;
    initialCode?: string;
}

// Declare monaco on window for TypeScript to avoid errors
declare global {
    interface Window {
        monaco: any;
        require: any;
    }
}

export const InlineCodeTool: React.FC<ToolProps> = ({ showToast, insertHtml, closeModal, initialCode = '' }) => {
    const [language, setLanguage] = useState('javascript');
    const editorContainerRef = useRef<HTMLDivElement>(null);
    const editorRef = useRef<any>(null); // To hold the editor instance

    // Initialize editor
    useEffect(() => {
        if (editorContainerRef.current && !editorRef.current) {
            // Monaco loader is assumed to be globally available via window.require
            window.require(['vs/editor/editor.main'], () => {
                if (!editorContainerRef.current) return; // Component might have unmounted
                const editor = window.monaco.editor.create(editorContainerRef.current, {
                    value: initialCode,
                    language: language,
                    automaticLayout: true,
                    minimap: { enabled: false },
                    theme: 'vs-dark',
                    wordWrap: 'on',
                    padding: { top: 10 }
                });
                editorRef.current = editor;
                editor.focus();
            });
        }

        // Cleanup on unmount
        return () => {
            editorRef.current?.dispose();
            editorRef.current = null;
        };
    }, []); // Run only once on mount

    // Update editor language when state changes
    useEffect(() => {
        if (editorRef.current && window.monaco) {
            const model = editorRef.current.getModel();
            if (model) {
                window.monaco.editor.setModelLanguage(model, language);
            }
        }
    }, [language]);

    const setTheme = (themeName: 'vs' | 'vs-dark' | 'hc-black') => {
        if (window.monaco && editorRef.current) {
            window.monaco.editor.setTheme(themeName);
        }
    };

    const handleInsert = () => {
        const code = editorRef.current?.getValue();
        if (!code || !code.trim()) {
            showToast('Cannot insert empty code snippet.', 'error');
            return;
        }
        // Escape HTML to prevent it from being rendered as HTML
        const escapedCode = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        
        const html = `<div class="code-wrapper" data-language="${language}" contenteditable="false">
            <div class="code-header">
                <span class="language-label">${language}</span>
                <button class="copy-code-btn">Copy</button>
            </div>
            <pre class="language-${language}" tabindex="0"><code class="language-${language}">${escapedCode}</code></pre>
        </div><p></p>`; // The <p> helps with placing the cursor after the block

        insertHtml(html);
        showToast('Code snippet inserted!');
        closeModal();
    };

    return (
        <div className="inline-code-tool-container">
            <h3>Insert Code Snippet</h3>
            <div className="code-tool-controls">
                <label htmlFor="lang-select">Language:</label>
                <select id="lang-select" value={language} onChange={e => setLanguage(e.target.value)}>
                    <option value="javascript">JavaScript</option>
                    <option value="python">Python</option>
                    <option value="java">Java</option>
                    <option value="csharp">C#</option>
                    <option value="html">HTML</option>
                    <option value="css">CSS</option>
                    <option value="json">JSON</option>
                    <option value="typescript">TypeScript</option>
                    <option value="bash">Bash</option>
                    <option value="text">Plain Text</option>
                </select>
                <div className="code-tool-theme-controls">
                    <label>Theme:</label>
                    <button className="theme-btn" onClick={() => setTheme('vs')}>Light</button>
                    <button className="theme-btn" onClick={() => setTheme('vs-dark')}>Dark</button>
                    <button className="theme-btn" onClick={() => setTheme('hc-black')}>High Contrast</button>
                </div>
            </div>
            <div
                ref={editorContainerRef}
                className="monaco-editor-container"
                aria-label="Code editor"
            />
            <div className="modal-buttons">
                <button className="modal-button secondary" onClick={closeModal}>Cancel</button>
                <button className="modal-button primary" onClick={handleInsert}>Insert</button>
            </div>
        </div>
    );
};
