/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface MultiReplyBarProps {
  selections: string[];
  onRemove: (index: number) => void;
}

export const MultiReplyBar: React.FC<MultiReplyBarProps> = ({ selections, onRemove }) => {
  return (
    <div className="multi-reply-bar" aria-label="Selected quotes for reply">
      <div className="reply-pills-container">
        {selections.map((selection, index) => (
          <div key={index} className="reply-pill">
            <span className="reply-pill-text">"{selection}"</span>
            <button 
              onClick={() => onRemove(index)} 
              className="reply-pill-remove"
              aria-label={`Remove quote: ${selection}`}
            >
              &times;
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
