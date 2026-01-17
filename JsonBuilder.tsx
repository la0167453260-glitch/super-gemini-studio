/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useRef } from 'react';

// This is a complex component extracted from a larger editor.
// It contains all the logic for a visual JSON builder.

interface ToolProps {
    showToast: (msg: string, type?: 'info' | 'error') => void;
    insertHtml: (html: string) => void;
    closeModal: () => void;
}

export const JsonBuilder = ({ showToast, insertHtml, closeModal }: ToolProps) => {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const insertBtn = container.querySelector('#dg-insert-btn') as HTMLButtonElement;
        
        // --- JSON Builder Logic ---
        const initJsonBuilder = () => {
            const rootArrayEl = container.querySelector('#v2-rootArray');
            const previewEl = container.querySelector('#v2-preview');
            const errorsEl = container.querySelector('#v2-errors');
            if (!rootArrayEl || !previewEl || !errorsEl) return;

            (container.querySelector('#v2-addObjectBtn') as HTMLElement).onclick = () => { addObjectCard(); render(); };
            (container.querySelector('#v2-copyBtn') as HTMLElement).onclick = copyJSON;
            (container.querySelector('#v2-importBtn') as HTMLElement).onclick = () => (container.querySelector('#v2-fileInput') as HTMLElement).click();
            (container.querySelector('#v2-fileInput') as HTMLInputElement).onchange = handleFile;
            
            function addObjectCard(obj?: any) {
                const card = document.createElement('div');
                card.className = 'card';
                card.innerHTML = `
                <div class="card-row">
                    <div><strong>Object</strong> <span class="small muted">(element)</span></div>
                    <div class="row-actions">
                    <button class="btn-icon" data-action="delete-card" title="Delete Object">✕</button>
                    </div>
                </div>
                <div class="fields"></div>
                <button class="add-btn" style="margin-top:8px;" data-action="add-field">+ Add field</button>
                `;

                const fieldsContainer = card.querySelector('.fields')!;
                if (obj && Array.isArray(obj.fields)) {
                    obj.fields.forEach((f:any) => fieldsContainer.appendChild(createFieldRow(f)));
                } else {
                    fieldsContainer.appendChild(createFieldRow());
                }

                (card.querySelector('[data-action="add-field"]') as HTMLElement).onclick = () => {
                    fieldsContainer.appendChild(createFieldRow());
                    render();
                };
                (card.querySelector('[data-action="delete-card"]') as HTMLElement).onclick = () => {
                    card.remove();
                    render();
                };

                rootArrayEl.appendChild(card);
                return card;
            }

            function createFieldRow(field?: any) {
                const row = document.createElement('div');
                row.className = 'field';

                const keyWrap = document.createElement('label');
                keyWrap.className = 'key field-key';
                keyWrap.innerHTML = `<span class="key-quote">"</span><input type="text" placeholder="key" value="${field?.key || ''}"><span class="key-quote">" : </span>`;
                
                const typeSelect = document.createElement('select');
                ['string', 'number', 'object', 'array', 'boolean', 'null'].forEach(t => {
                    const o = document.createElement('option');
                    o.value = t; o.textContent = t;
                    typeSelect.appendChild(o);
                });
                if (field) typeSelect.value = field.type;

                const valueEditor = document.createElement('div');
                valueEditor.className = 'value-editor';

                const deleteFieldBtn = document.createElement('button');
                deleteFieldBtn.innerHTML = '✕';
                deleteFieldBtn.className = 'btn-icon';
                deleteFieldBtn.title="Delete Field";
                deleteFieldBtn.onclick = () => { row.remove(); render(); };

                function setEditorForType(type: string, initialData?: any) {
                    valueEditor.innerHTML = '';
                    if (type === 'string') {
                        const inp = document.createElement('input'); inp.type = 'text';
                        inp.value = (typeof initialData === 'string') ? initialData : '';
                        inp.oninput = render; valueEditor.appendChild(inp);
                    } else if (type === 'number') {
                        const inp = document.createElement('input'); inp.type = 'number';
                        inp.value = (typeof initialData === 'number') ? String(initialData) : '';
                        inp.oninput = render; valueEditor.appendChild(inp);
                    } else if (type === 'boolean') {
                        const sel = document.createElement('select');
                        sel.innerHTML = `<option value="true">true</option><option value="false">false</option>`;
                        if (typeof initialData === 'boolean') sel.value = String(initialData);
                        sel.onchange = render; valueEditor.appendChild(sel);
                    } else if (type === 'null') {
                        valueEditor.innerHTML = `<span class="muted" style="padding: 6px 8px;">null</span>`;
                    } else if (type === 'object') {
                        const container = document.createElement('div');
                        container.style.paddingLeft = '10px'; container.style.borderLeft = '1px solid var(--border)';
                        const fields = document.createElement('div'); fields.className = 'fields';
                        if (Array.isArray(initialData)) {
                            initialData.forEach((f: any) => fields.appendChild(createFieldRow(f)));
                        } else {
                            fields.appendChild(createFieldRow());
                        }
                        const addBtn = document.createElement('button'); addBtn.textContent = '+ Add inner field'; addBtn.className = 'ghost';
                        addBtn.onclick = (e) => { e.preventDefault(); fields.appendChild(createFieldRow()); render(); };
                        container.append(fields, addBtn); valueEditor.appendChild(container);
                    } else if (type === 'array') {
                        const arrWrap = document.createElement('div'); const itemsWrap = document.createElement('div');
                        function addArrayItem(itemValue: any) {
                            const itemRow = document.createElement('div'); itemRow.className = 'array-item';
                            const valueType = itemValue === null ? 'null' : typeof itemValue;
                            const typeSel = document.createElement('select');
                            ['string', 'number', 'object'].forEach(t => { const o = document.createElement('option'); o.value = t; o.textContent = t; typeSel.appendChild(o); });
                            if (valueType === 'object') typeSel.value = 'object'; else if (valueType === 'number') typeSel.value = 'number'; else typeSel.value = 'string';
                            const editor = document.createElement('div'); editor.style.flex = '1';
                            function makeEditor(type: string, value?: any) {
                                editor.innerHTML = '';
                                if (type === 'string') {
                                    const i = document.createElement('input'); i.type='text'; i.value = value || ''; i.oninput = render; editor.appendChild(i);
                                } else if (type === 'number') {
                                    const i = document.createElement('input'); i.type='number'; i.value = value || ''; i.oninput = render; editor.appendChild(i);
                                } else if (type === 'object') {
                                    const fields = document.createElement('div'); fields.className = 'fields';
                                    const fData = value ? Object.entries(value).map(([k, v]) => serializeFieldFromValue(k, v)) : [];
                                    if (fData.length > 0) { fData.forEach((f:any) => fields.appendChild(createFieldRow(f))); } else { fields.appendChild(createFieldRow()); }
                                    const addf = document.createElement('button'); addf.textContent = '+ Add field'; addf.className = 'ghost';
                                    addf.onclick = (e) => { e.preventDefault(); fields.appendChild(createFieldRow()); render(); };
                                    editor.append(fields, addf);
                                }
                            }
                            makeEditor(typeSel.value, itemValue);
                            typeSel.onchange = () => { makeEditor(typeSel.value); render(); };
                            const del = document.createElement('button'); del.textContent = '✕'; del.className = 'btn-icon';
                            del.onclick = () => { itemRow.remove(); render(); };
                            itemRow.append(typeSel, editor, del); itemsWrap.appendChild(itemRow);
                        }
                        if (Array.isArray(initialData)) { initialData.forEach(addArrayItem); }
                        const addItemBtn = document.createElement('button'); addItemBtn.textContent = '+ Add element'; addItemBtn.className = 'ghost';
                        addItemBtn.onclick = (e) => { e.preventDefault(); addArrayItem(''); render(); };
                        arrWrap.append(itemsWrap, addItemBtn); valueEditor.appendChild(arrWrap);
                    }
                }
                const initialValue = (field?.type === 'object') ? field.fields : (field?.type === 'array') ? field.items : field?.value;
                setEditorForType(field?.type || 'string', initialValue);
                typeSelect.onchange = () => { setEditorForType(typeSelect.value); render(); };
                (keyWrap.querySelector('input') as HTMLInputElement).oninput = render;
                row.append(keyWrap, typeSelect, valueEditor, deleteFieldBtn);
                return row;
            }

            function collectAndValidate() {
                const data: any[] = []; const errors: string[] = [];
                for (const card of Array.from(rootArrayEl.children)) {
                    const obj: {[key: string]: any} = {}; const keysSeen = new Set();
                    const fieldsContainer = card.querySelector(':scope > .fields');
                    if (!fieldsContainer) continue;
                    for (const fieldRow of Array.from(fieldsContainer.children)) {
                        const keyInput = fieldRow.querySelector(':scope > label.key > input[type=text]') as HTMLInputElement;
                        const key = keyInput?.value?.trim();
                        if (!key) { errors.push('Empty key found.'); continue; }
                        if (keysSeen.has(key)) { errors.push(`Duplicate key "${key}"`); continue; }
                        keysSeen.add(key);
                        const type = (fieldRow.querySelector(':scope > select') as HTMLSelectElement)?.value;
                        obj[key] = readValueFromField(fieldRow, type);
                    }
                    data.push(obj);
                }
                return { valid: errors.length === 0, errs: [...new Set(errors)], data };
            }

            function readValueFromField(fieldRow: Element, type: string): any {
                const valueEditor = fieldRow.querySelector(':scope > .value-editor');
                if (!valueEditor) return null;
                switch (type) {
                case 'string': return (valueEditor.querySelector('input[type=text]') as HTMLInputElement)?.value || '';
                case 'number': const numVal = (valueEditor.querySelector('input[type=number]') as HTMLInputElement)?.value; return numVal !== '' ? Number(numVal) : null;
                case 'boolean': return (valueEditor.querySelector('select') as HTMLSelectElement)?.value === 'true';
                case 'null': return null;
                case 'object':
                    const nestedObj: {[key: string]: any} = {};
                    const nestedFieldsContainer = valueEditor.querySelector('.fields');
                    if (!nestedFieldsContainer) return nestedObj;
                    for (const nestedFieldRow of Array.from(nestedFieldsContainer.children)) {
                    const key = (nestedFieldRow.querySelector(':scope > label.key > input[type=text]') as HTMLInputElement)?.value?.trim();
                    if (!key) continue;
                    const nestedType = (nestedFieldRow.querySelector(':scope > select') as HTMLSelectElement)?.value;
                    nestedObj[key] = readValueFromField(nestedFieldRow, nestedType);
                    }
                    return nestedObj;
                case 'array':
                    const arr: any[] = [];
                    for (const itemRow of Array.from(valueEditor.querySelectorAll('.array-item'))) {
                        const itemType = (itemRow.querySelector(':scope > select') as HTMLSelectElement)?.value;
                        const editorDiv = itemRow.querySelector(':scope > div');
                        if (!editorDiv) continue;
                        if (itemType === 'string') {
                            arr.push((editorDiv.querySelector('input[type=text]') as HTMLInputElement)?.value || '');
                        } else if (itemType === 'number') {
                            const val = (editorDiv.querySelector('input[type=number]') as HTMLInputElement)?.value;
                            arr.push(val !== '' ? Number(val) : null);
                        } else if (itemType === 'object') {
                            const arrObj: {[key: string]: any} = {};
                            const fieldsContainer = editorDiv.querySelector(':scope > .fields');
                            if (fieldsContainer) {
                                for (const objFieldRow of Array.from(fieldsContainer.children)) {
                                    const key = (objFieldRow.querySelector(':scope > label.key > input[type=text]') as HTMLInputElement)?.value?.trim();
                                    if (key) {
                                        const type = (objFieldRow.querySelector(':scope > select') as HTMLSelectElement)?.value;
                                        arrObj[key] = readValueFromField(objFieldRow, type);
                                    }
                                }
                            }
                            arr.push(arrObj);
                        }
                    }
                    return arr;
                default: return null;
                }
            }

            function showErrors(errs: string[]) { errorsEl.innerHTML = errs.length > 0 ? `<div class="error">${errs.join('<br>')}</div>` : ''; }
            
            function render() {
                const { errs, data } = collectAndValidate(); 
                showErrors(errs); 
                const jsonString = JSON.stringify(data, null, 2);
                previewEl.textContent = jsonString;
            }

            function copyJSON() { if (!collectAndValidate().valid) { showToast('Fix errors before copying.', 'error'); return; } navigator.clipboard.writeText(previewEl.textContent!).then(() => showToast('Copied to clipboard')); }
            
            function handleFile(e: Event) { 
                const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return; 
                const reader = new FileReader(); 
                reader.onload = () => { 
                    try { 
                        const parsed = JSON.parse(reader.result as string); 
                        rootArrayEl.innerHTML = ''; 
                        if (Array.isArray(parsed)) { 
                            parsed.forEach((item: any) => { 
                                if (item && typeof item === 'object') { 
                                    const fields = Object.entries(item).map(([k, v]) => serializeFieldFromValue(k, v)); 
                                    addObjectCard({ fields }); 
                                } 
                            }); 
                        } else { 
                            showToast('Imported JSON must be an array of objects.', 'error'); 
                        } 
                        render(); 
                    } catch (err: any) { 
                        showToast('Failed to parse JSON: ' + err.message, 'error'); 
                    } 
                }; 
                reader.readAsText(f);
                (e.target as HTMLInputElement).value = ''; // Reset file input
            }

            function serializeFieldFromValue(key: string, val: any): any {
                const type = val === null ? 'null' : Array.isArray(val) ? 'array' : typeof val;
                switch (type) {
                case 'string': case 'number': case 'boolean': case 'null': return { key, type, value: val };
                case 'object': const fields = Object.entries(val).map(([k, v]) => serializeFieldFromValue(k, v)); return { key, type: 'object', fields };
                case 'array': return { key, type: 'array', items: val };
                default: return { key, type: 'string', value: String(val) };
                }
            }
            
            if(rootArrayEl.children.length === 0) {
                addObjectCard({ fields: [
                    { key: "name", type: "string", value: "Product A" },
                    { key: "price", type: "number", value: 99.99 },
                    { key: "inStock", type: "boolean", value: true }
                ]}); 
            }
            render();
        }

        insertBtn.addEventListener('click', () => {
            const previewEl = container.querySelector('#v2-preview') as HTMLPreElement;
            const jsonOutput = previewEl?.textContent || '';
            try {
                JSON.parse(jsonOutput); // Validate
                const escapedJson = jsonOutput.replace(/</g, '&lt;').replace(/>/g, '&gt;');
                const language = 'json';
                const html = `<div class="code-wrapper" data-language="${language}" contenteditable="false">
                    <div class="code-header">
                        <span class="language-label">${language}</span>
                        <button class="copy-code-btn">Copy</button>
                    </div>
                    <pre class="language-${language}" tabindex="0"><code class="language-${language}">${escapedJson}</code></pre>
                </div><p></p>`;
                insertHtml(html);
                showToast('JSON object inserted!');
                closeModal();
            } catch (e) {
                showToast('Cannot insert invalid JSON.', 'error');
            }
        });

        initJsonBuilder();

    }, [closeModal, insertHtml, showToast]);

    return (
        <div ref={containerRef} className="json-builder-container">
            <h4>JSON Builder</h4>
            
            <div id="dg-json-builder-area">
                <div className="v2-header">
                    <div><strong>JSON Editor</strong> <span className="small muted">Create an array of objects</span></div>
                    <div className="v2-controls">
                        <button id="v2-importBtn" className="ghost" title="Import from .json file">Import</button>
                        <button id="v2-addObjectBtn" title="Add new object to root array">+ Add Object</button>
                        <button id="v2-copyBtn" className="ghost" title="Copy JSON to clipboard">Copy</button>
                    </div>
                </div>
                <main className="pane v2-main-pane" id="v2-editorPane">
                    <div id="v2-rootArray"></div>
                </main>
                <div id="v2-errors"></div>
                <div className="small muted" style={{marginTop:'12px'}}>JSON Raw Output</div>
                <pre id="v2-preview" className="json-preview" aria-live="polite"></pre>
                <input type="file" id="v2-fileInput" style={{display:'none'}} accept="application/json" />
            </div>

            <hr style={{margin: '20px 0 10px'}}/>
            <button className="insert-btn" id="dg-insert-btn">Insert into Chat</button>
        </div>
    );
};