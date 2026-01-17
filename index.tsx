/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Chat } from '@google/genai';
import Markdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import remarkGfm from 'remark-gfm';
import { MultiReplyBar } from './reply.tsx';
import { Toolbar } from './toolbar.tsx';
import { JsonBuilder } from './JsonBuilder.tsx';
import { TableTool } from './TableTool.tsx';
import { ChartTool } from './ChartTool.tsx';
import { InlineCodeTool } from './InlineCodeTool.tsx';

// NOTE: This is a client-side app. Do not use process.env.
// The API key should be securely managed, e.g., by a backend proxy.
// For this example, we'll use a placeholder.
const API_KEY = process.env.API_KEY;

interface Message {
  role: 'user' | 'model';
  text: string;
}

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isEditorEmpty, setIsEditorEmpty] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [chat, setChat] = useState<Chat | null>(null);
  const [multiReplySelections, setMultiReplySelections] = useState<string[]>([]);
  const [selectionPopup, setSelectionPopup] = useState<{ text: string; top: number; left: number; } | null>(null);
  
  // Modal states
  const [isLinkModalVisible, setIsLinkModalVisible] = useState(false);
  const [isJsonBuilderVisible, setIsJsonBuilderVisible] = useState(false);
  const [isTableToolVisible, setIsTableToolVisible] = useState(false);
  const [isChartToolVisible, setIsChartToolVisible] = useState(false);
  const [isInlineCodeToolVisible, setIsInlineCodeToolVisible] = useState(false);
  const [isPlusMenuVisible, setIsPlusMenuVisible] = useState(false);

  // Link modal state
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  
  // Code tool state
  const [initialCode, setInitialCode] = useState('');

  // Toast state
  const [toast, setToast] = useState<{ msg: string; type: 'info' | 'error' } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const messageListRef = useRef<HTMLDivElement>(null);
  const savedSelectionRef = useRef<Range | null>(null);
  const appRef = useRef<HTMLDivElement>(null);


  useEffect(() => {
    if (!API_KEY) {
      setError("API_KEY is not set. Please configure it.");
      return;
    }
    try {
      const ai = new GoogleGenAI({ apiKey: API_KEY });
      const chatInstance = ai.chats.create({
        model: 'gemini-2.5-flash',
      });
      setChat(chatInstance);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to initialize AI model.');
      console.error(e);
    }
  }, []);
  
  // Effect to close plus menu on outside click
  useEffect(() => {
    const closeMenu = () => setIsPlusMenuVisible(false);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);
  
  const showToast = useCallback((msg: string, type: 'info' | 'error' = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2500);
  }, []);

  // Effect to handle clicks on dynamically added copy buttons in code blocks.
  // This listener is on the app root to catch clicks in both the message list and the editor.
  useEffect(() => {
    const appElement = appRef.current;
    if (!appElement) return;

    const handleClick = (event: MouseEvent) => {
      const copyBtn = (event.target as HTMLElement).closest('.copy-code-btn');

      if (copyBtn) {
        event.preventDefault(); // Prevent editor from misinterpreting the click
        const codeWrapper = copyBtn.closest('.code-wrapper');
        const codeEl = codeWrapper?.querySelector('code');
        
        if (codeEl) {
          navigator.clipboard.writeText(codeEl.innerText).then(() => {
            copyBtn.textContent = 'Copied!';
            copyBtn.classList.add('copied');
            setTimeout(() => {
              copyBtn.textContent = 'Copy';
              copyBtn.classList.remove('copied');
            }, 2000);
          }).catch(err => {
            console.error('Failed to copy code:', err);
            showToast('Failed to copy code.', 'error');
          });
        }
      }
    };

    appElement.addEventListener('click', handleClick);
    return () => appElement.removeEventListener('click', handleClick);
  }, [showToast]);


  const handleAddSelection = (text: string) => {
    if (text && !multiReplySelections.includes(text)) {
      setMultiReplySelections(prev => [...prev, text]);
    }
    setSelectionPopup(null);
  };

  const handleRemoveSelection = (indexToRemove: number) => {
    setMultiReplySelections(prev => prev.filter((_, index) => index !== indexToRemove));
  };

  const insertHtmlAtCursor = useCallback((html: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = savedSelectionRef.current || sel.getRangeAt(0);
      range.deleteContents();
      const el = document.createElement("div");
      el.innerHTML = html;
      const frag = document.createDocumentFragment();
      let node, lastNode;
      while ((node = el.firstChild)) {
        lastNode = frag.appendChild(node);
      }
      range.insertNode(frag);
      if (lastNode) {
        const newRange = document.createRange();
        newRange.setStartAfter(lastNode);
        newRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(newRange);
      }
    }
     // After inserting content, update the editor's empty state
    handleEditorInput({ currentTarget: editorRef.current } as React.FormEvent<HTMLDivElement>);
  }, []);

  const handleSendMessage = async () => {
    const editor = editorRef.current;
    if (!editor || isLoading || !chat) return;

    const content = editor.innerHTML.trim();
    if (!content && multiReplySelections.length === 0) return;

    const textToSend = multiReplySelections.length > 0
      ? `${multiReplySelections.map(s => `> "${s}"`).join('\n')}<br><br>${content}`
      : content;

    const userMessage: Message = { role: 'user', text: textToSend };
    setMessages(prev => [...prev, userMessage]);
    
    editor.innerHTML = '';
    setIsEditorEmpty(true);
    setMultiReplySelections([]);
    setIsLoading(true);
    setError(null);

    try {
      const stream = await chat.sendMessageStream({ message: textToSend });
      let modelResponse = '';
      setMessages(prev => [...prev, { role: 'model', text: '...' }]);

      for await (const chunk of stream) {
        modelResponse += chunk.text;
        setMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1].text = modelResponse;
          return newMessages;
        });
      }
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'An unexpected error occurred.';
      setError(`Error: ${errorMessage}`);
      setMessages(prev => prev.filter(msg => msg.text !== '...')); // Clean up placeholder
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleMouseUp = (event: React.MouseEvent) => {
    const selection = window.getSelection();
    
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const container = range.commonAncestorContainer;
      const modelBubble = (container.nodeType === Node.TEXT_NODE ? container.parentElement : container as Element)?.closest('.message-bubble.model');
      
      const selectedText = selection.toString().trim();

      if (modelBubble && selectedText) {
        const rect = range.getBoundingClientRect();
        const containerRect = messageListRef.current?.getBoundingClientRect();
        if (containerRect) {
          setSelectionPopup({
            text: selectedText,
            top: rect.top - containerRect.top + rect.height + messageListRef.current.scrollTop,
            left: rect.left - containerRect.left + rect.width / 2,
          });
        }
        return;
      }
    }
    
    if (!(event.target as HTMLElement).closest('.selection-popup')) {
      setSelectionPopup(null);
    }
  };
  
  const handleSaveLink = () => {
      if (linkUrl) {
          const text = linkText || linkUrl;
          const linkHtml = `<a href="${linkUrl}" target="_blank" rel="noopener noreferrer">${text}</a>`;
          if (savedSelectionRef.current) {
              const selection = window.getSelection();
              selection?.removeAllRanges();
              selection?.addRange(savedSelectionRef.current);
          }
          insertHtmlAtCursor(linkHtml);
      }
      setIsLinkModalVisible(false);
  };

  const handleToolbarCommand = (command: string, value?: string) => {
    const editor = editorRef.current;
    if (!editor) return;

    if (command === 'insertLink' || command === 'table' || command === 'chart' || command === 'code') {
        editor.focus();
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
            savedSelectionRef.current = selection.getRangeAt(0).cloneRange();
        } else {
            savedSelectionRef.current = null;
        }

        if (command === 'insertLink') {
            setLinkText(selection?.toString() || '');
            setLinkUrl('https://');
            setIsLinkModalVisible(true);
        } else if (command === 'table') {
            setIsTableToolVisible(true);
        } else if (command === 'chart') {
            setIsChartToolVisible(true);
        } else if (command === 'code') {
            setInitialCode(selection?.toString() || '');
            setIsInlineCodeToolVisible(true);
        }
        return;
    }
    
    editor.focus();
    document.execCommand(command, false, value);
  };
  
  const handleEditorInput = (e: React.FormEvent<HTMLDivElement>) => {
    const editor = e.currentTarget;
    const hasText = editor.textContent?.trim();
    const hasMeaningfulContent = hasText || editor.querySelector('img, table, a, pre, ul, ol');
    setIsEditorEmpty(!hasMeaningfulContent);
  };

  return (
    <div className="chat-app" ref={appRef}>
      <header className="app-header">
        <h1>Gemini Chat</h1>
      </header>
      <div 
        ref={messageListRef} 
        className="message-list" 
        aria-live="polite" 
        onMouseUp={handleMouseUp}
        onScroll={() => setSelectionPopup(null)}
      >
        {messages.map((msg, index) => (
          <div key={index} className={`message-bubble ${msg.role}`}>
            <div className="message-content">
              <Markdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>{msg.text}</Markdown>
            </div>
          </div>
        ))}
         {isLoading && (!messages.length || messages[messages.length - 1]?.role !== 'model') && (
          <div className="message-bubble model">
            <div className="message-content loading-dots">
                <span>.</span><span>.</span><span>.</span>
            </div>
          </div>
        )}
        {selectionPopup && (
          <button
            className="selection-popup"
            style={{ top: selectionPopup.top, left: selectionPopup.left }}
            onClick={() => handleAddSelection(selectionPopup.text)}
            aria-label="Add selection to reply"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
              <path d="M6 17h3l2-4V7H5v6h3zm8 0h3l2-4V7h-6v6h3z"/>
            </svg>
            Quote Reply
          </button>
        )}
        <div ref={messagesEndRef} />
      </div>
      {error && <div className="error-message" role="alert">{error}</div>}
      <div className="input-container">
        <Toolbar onCommand={handleToolbarCommand} disabled={isLoading || !chat} />
        {multiReplySelections.length > 0 && (
          <MultiReplyBar
            selections={multiReplySelections}
            onRemove={handleRemoveSelection}
          />
        )}
        <footer className="input-area">
          <div
            id="prompt-editor"
            ref={editorRef}
            contentEditable={!isLoading && !!chat}
            onInput={handleEditorInput}
            onKeyDown={handleKeyDown}
            aria-label="Chat input"
            role="textbox"
          />
          <div className="plus-menu-wrapper">
            <button
              className="feature-button"
              aria-label="Add features"
              disabled={isLoading || !chat}
              onClick={(e) => { e.stopPropagation(); setIsPlusMenuVisible(v => !v); }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
                <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
              </svg>
            </button>
            {isPlusMenuVisible && (
              <div className="plus-menu" onClick={(e) => e.stopPropagation()}>
                <button onClick={() => { setIsJsonBuilderVisible(true); setIsPlusMenuVisible(false); }}>
                  JSON Builder
                </button>
              </div>
            )}
          </div>
          <button 
            onClick={handleSendMessage} 
            disabled={isLoading || (isEditorEmpty && multiReplySelections.length === 0) || !chat} 
            aria-label="Send message"
            className="send-button"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2 .01 7z"/>
            </svg>
          </button>
        </footer>
      </div>
      
      {toast && <div id="toast" className="show" style={{ background: toast.type === 'error' ? '#e74c3c' : '#2c3e50' }}>{toast.msg}</div>}

      {isLinkModalVisible && (
        <div className="modal-overlay" onMouseDown={() => setIsLinkModalVisible(false)}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
                <button className="modal-close-btn" onClick={() => setIsLinkModalVisible(false)}>✕</button>
                <h3>Insert Link</h3>
                <input type="text" placeholder="URL" value={linkUrl} onChange={e => setLinkUrl(e.target.value)} autoFocus/>
                <input type="text" placeholder="Text to display" value={linkText} onChange={e => setLinkText(e.target.value)} />
                <div className="modal-buttons">
                    <button className="modal-button secondary" onClick={() => setIsLinkModalVisible(false)}>Cancel</button>
                    <button className="modal-button primary" onClick={handleSaveLink}>Save</button>
                </div>
            </div>
        </div>
      )}

      {isJsonBuilderVisible && (
        <div className="modal-overlay" onMouseDown={() => setIsJsonBuilderVisible(false)}>
            <div className="modal-content wide-modal" onMouseDown={(e) => e.stopPropagation()}>
                <button className="modal-close-btn" onClick={() => setIsJsonBuilderVisible(false)}>✕</button>
                <JsonBuilder
                   showToast={showToast}
                   insertHtml={insertHtmlAtCursor}
                   closeModal={() => setIsJsonBuilderVisible(false)}
                 />
            </div>
        </div>
      )}

      {isTableToolVisible && (
        <div className="modal-overlay" onMouseDown={() => setIsTableToolVisible(false)}>
            <div className="modal-content wide-modal" onMouseDown={(e) => e.stopPropagation()}>
                <button className="modal-close-btn" onClick={() => setIsTableToolVisible(false)}>✕</button>
                <TableTool
                   showToast={showToast}
                   insertHtml={insertHtmlAtCursor}
                   closeModal={() => setIsTableToolVisible(false)}
                 />
            </div>
        </div>
      )}

      {isChartToolVisible && (
        <div className="modal-overlay" onMouseDown={() => setIsChartToolVisible(false)}>
            <div className="modal-content wide-modal" onMouseDown={(e) => e.stopPropagation()}>
                <button className="modal-close-btn" onClick={() => setIsChartToolVisible(false)}>✕</button>
                <ChartTool
                   showToast={showToast}
                   insertHtml={insertHtmlAtCursor}
                   closeModal={() => setIsChartToolVisible(false)}
                 />
            </div>
        </div>
      )}

      {isInlineCodeToolVisible && (
        <div className="modal-overlay" onMouseDown={() => setIsInlineCodeToolVisible(false)}>
            <div className="modal-content wide-modal" onMouseDown={(e) => e.stopPropagation()}>
                <button className="modal-close-btn" onClick={() => setIsInlineCodeToolVisible(false)}>✕</button>
                <InlineCodeTool
                   showToast={showToast}
                   insertHtml={insertHtmlAtCursor}
                   closeModal={() => setIsInlineCodeToolVisible(false)}
                   initialCode={initialCode}
                 />
            </div>
        </div>
      )}
    </div>
  );
};

const container = document.getElementById('root');
const root = createRoot(container!);
root.render(<App />);