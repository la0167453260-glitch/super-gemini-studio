/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';

interface ToolbarButtonProps {
  title: string;
  onClick: (e: React.MouseEvent) => void;
  children: React.ReactNode;
  disabled?: boolean;
}

const ToolbarButton: React.FC<ToolbarButtonProps> = ({ title, onClick, children, disabled }) => (
  <button className="toolbar-button" title={title} onMouseDown={e => e.preventDefault()} onClick={onClick} aria-label={title} disabled={disabled}>
    {children}
  </button>
);

const ToolbarSeparator: React.FC = () => <div className="toolbar-separator"></div>;

interface ToolbarProps {
  onCommand: (command: string, value?: string) => void;
  disabled?: boolean;
}

export const Toolbar: React.FC<ToolbarProps> = ({ onCommand, disabled }) => {
  const [visibleDropdown, setVisibleDropdown] = useState<string | null>(null);

  const FONT_SIZES_MAP: { [key: string]: string } = {
    '1': '10px',
    '2': '13px',
    '3': '16px',
    '4': '18px',
    '5': '24px',
    '6': '32px',
    '7': '48px',
  };

  const handleDropdownToggle = (e: React.MouseEvent, dropdownId: string) => {
    e.stopPropagation();
    setVisibleDropdown(prev => (prev === dropdownId ? null : dropdownId));
  };

  useEffect(() => {
    const closeMenu = () => setVisibleDropdown(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  return (
    <div className="toolbar" aria-label="Text formatting toolbar">
      <div className="toolbar-group">
        <ToolbarButton title="Bold" onClick={() => onCommand('bold')} disabled={disabled}><b>B</b></ToolbarButton>
        <ToolbarButton title="Italic" onClick={() => onCommand('italic')} disabled={disabled}><i>I</i></ToolbarButton>
        <ToolbarButton title="Underline" onClick={() => onCommand('underline')} disabled={disabled}><u>U</u></ToolbarButton>
        <ToolbarButton title="Strikethrough" onClick={() => onCommand('strikeThrough')} disabled={disabled}><s style={{ textDecoration: 'line-through' }}>S</s></ToolbarButton>
      </div>
      <ToolbarSeparator />
      <div className="toolbar-group">
         <div className="toolbar-dropdown-wrapper">
            <ToolbarButton title="Text Size" onClick={(e) => handleDropdownToggle(e, 'font-size')} disabled={disabled}>
                <span style={{fontWeight: 'bold'}}>T</span><span style={{fontSize: '0.8em', marginLeft: '1px'}}>&#x2195;</span>
            </ToolbarButton>
            {visibleDropdown === 'font-size' && (
                <div className="toolbar-dropdown" onClick={(e) => e.stopPropagation()}>
                {Object.keys(FONT_SIZES_MAP).map(val => (
                    <button key={val} onMouseDown={e => e.preventDefault()} onClick={() => { onCommand('fontSize', val); setVisibleDropdown(null); }}>
                    <span style={{ fontSize: FONT_SIZES_MAP[val] }}>Size {val}</span>
                    </button>
                ))}
                </div>
            )}
         </div>
         <div className="toolbar-color-picker" title="Text Color">
            <b style={{borderBottom: '3px solid', pointerEvents: 'none'}}>A</b>
            <input type="color" onInput={(e) => onCommand('foreColor', (e.target as HTMLInputElement).value)} disabled={disabled} aria-label="Text Color" />
         </div>
         <div className="toolbar-color-picker" title="Highlight Color">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="18" height="18" style={{pointerEvents: 'none'}}><path d="M15.243 4.515l3.242 3.243-1.06 1.06-3.243-3.242 1.06-1.06zm-1.06 1.06l-9.192 9.192-1.768 4.242 4.242-1.768 9.192-9.192-2.474-2.474z"/></svg>
            <input type="color" onInput={(e) => onCommand('backColor', (e.target as HTMLInputElement).value)} disabled={disabled} aria-label="Highlight Color" />
         </div>
      </div>
       <ToolbarSeparator />
      <div className="toolbar-group">
        <ToolbarButton title="Insert Link" onClick={() => onCommand('insertLink')} disabled={disabled}>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/></svg>
        </ToolbarButton>
        <ToolbarButton title="Code" onClick={() => onCommand('code')} disabled={disabled}>&lt;/&gt;</ToolbarButton>
      </div>
       <ToolbarSeparator />
       <div className="toolbar-group">
        <ToolbarButton title="Bulleted List" onClick={() => onCommand('insertUnorderedList')} disabled={disabled}>
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M4 18h16v-2H4v2zm0-5h16v-2H4v2zm0-7v2h16V6H4z"/></svg>
        </ToolbarButton>
        <ToolbarButton title="Numbered List" onClick={() => onCommand('insertOrderedList')} disabled={disabled}>
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M2 17h2v.5H3v1h1v.5H2v1h3v-4H2v1zm1-9h1V4H2v1h1v3zm-1 3h1.8L2 13.1v.9h3v-1H3.2L5 11.9v-.9H2v1zm17-5H7v2h12V6zm0 4H7v2h12v-2zm0 4H7v2h12v-2z"/></svg>
        </ToolbarButton>
        <div className="toolbar-dropdown-wrapper">
          <ToolbarButton title="Align" onClick={(e) => handleDropdownToggle(e, 'align')} disabled={disabled}>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M15 15H3v2h12v-2zm0-8H3v2h12V7zM3 13h18v-2H3v2zm0 8h18v-2H3v2zM3 3v2h18V3H3z"/></svg>
          </ToolbarButton>
          {visibleDropdown === 'align' && (
              <div className="toolbar-dropdown" onClick={(e) => e.stopPropagation()}>
                  <button onMouseDown={e => e.preventDefault()} onClick={() => { onCommand('justifyLeft'); setVisibleDropdown(null); }}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M15 15H3v2h12v-2zm0-8H3v2h12V7zM3 13h18v-2H3v2zm0 8h18v-2H3v2zM3 3v2h18V3H3z"/></svg>
                      <span>Left</span>
                  </button>
                  <button onMouseDown={e => e.preventDefault()} onClick={() => { onCommand('justifyCenter'); setVisibleDropdown(null); }}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 15v2h10v-2H7zm-4 6h18v-2H3v2zm0-8h18v-2H3v2zm4-6v2h10V7H7zM3 3v2h18V3H3z"/></svg>
                      <span>Center</span>
                  </button>
                  <button onMouseDown={e => e.preventDefault()} onClick={() => { onCommand('justifyRight'); setVisibleDropdown(null); }}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M3 21h18v-2H3v2zm6-4h12v-2H9v2zm-6-4h18v-2H3v2zm6-4h12V7H9v2zM3 3v2h18V3H3z"/></svg>
                      <span>Right</span>
                  </button>
                  <button onMouseDown={e => e.preventDefault()} onClick={() => { onCommand('justifyFull'); setVisibleDropdown(null); }}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M3 21h18v-2H3v2zm0-4h18v-2H3v2zm0-4h18v-2H3v2zm0-4h18V7H3v2zm0-6v2h18V3H3z"/></svg>
                      <span>Justify</span>
                  </button>
              </div>
          )}
        </div>
      </div>
      <ToolbarSeparator />
       <div className="toolbar-group">
         <div className="toolbar-dropdown-wrapper">
            <ToolbarButton title="Data Tools" onClick={(e) => handleDropdownToggle(e, 'data-tools')} disabled={disabled}>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M20 2H4c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM8 20H4v-4h4v4zm0-6H4v-4h4v4zm0-6H4V4h4v4zm6 12h-4v-4h4v4zm0-6h-4v-4h4v4zm0-6h-4V4h4v4zm6 12h-4v-4h4v4zm0-6h-4v-4h4v4zm0-6h-4V4h4v4z"/></svg>
            </ToolbarButton>
            {visibleDropdown === 'data-tools' && (
                <div className="toolbar-dropdown" onClick={(e) => e.stopPropagation()}>
                    <button onMouseDown={e => e.preventDefault()} onClick={() => { onCommand('table'); setVisibleDropdown(null); }}>
                        Insert Table
                    </button>
                    <button onMouseDown={e => e.preventDefault()} onClick={() => { onCommand('chart'); setVisibleDropdown(null); }}>
                        Charts...
                    </button>
                </div>
            )}
         </div>
         <ToolbarButton title="LaTeX" onClick={() => onCommand('LaTex')} disabled={disabled}><span style={{fontFamily: 'Georgia, serif', fontSize: '1.2rem'}}>&radic;x</span></ToolbarButton>
         <ToolbarButton title="Share" onClick={() => onCommand('share')} disabled={disabled}>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3s3-1.34 3-3-1.34-3-3-3z"/></svg>
         </ToolbarButton>
      </div>
    </div>
  );
};