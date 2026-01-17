/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useRef } from 'react';

interface ToolProps {
    showToast: (msg: string, type?: 'info' | 'error') => void;
    insertHtml: (html: string) => void;
    closeModal: () => void;
}

export const TableTool = ({ showToast, insertHtml, closeModal }: ToolProps) => {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const controls = container.querySelector('#tb-controls') as HTMLElement;
        const wrapper = container.querySelector('#tb-wrapper') as HTMLElement;
        const insertBtn = container.querySelector('#tb-insert-btn') as HTMLButtonElement;
        if (!controls || !wrapper || !insertBtn) return;

        let gridData = [
            ['Header 1', 'Header 2', 'Header 3'],
            ['Cell 1.1', 'Cell 1.2', 'Cell 1.3'],
            ['Cell 2.1', 'Cell 2.2', 'Cell 2.3'],
        ];

        const renderTable = () => {
            wrapper.innerHTML = '';
            const table = document.createElement('table');
            
            const thead = table.createTHead();
            const headerRow = thead.insertRow();
            gridData[0].forEach((header, colIndex) => {
                const th = document.createElement('th');
                const input = document.createElement('input');
                input.value = header;
                input.oninput = (e) => { gridData[0][colIndex] = (e.target as HTMLInputElement).value; };
                th.appendChild(input);
                headerRow.appendChild(th);
            });
            
            const tbody = table.createTBody();
            gridData.slice(1).forEach((rowData, rowIndex) => {
                const row = tbody.insertRow();
                rowData.forEach((cellData, colIndex) => {
                    const cell = row.insertCell();
                    const input = document.createElement('input');
                    input.value = cellData;
                    input.oninput = (e) => { gridData[rowIndex + 1][colIndex] = (e.target as HTMLInputElement).value; };
                    cell.appendChild(input);
                });
            });
            wrapper.appendChild(table);
        };

        const addRow = () => {
            const newRow = Array(gridData[0].length).fill('');
            gridData.push(newRow);
            renderTable();
        };
        const addCol = () => {
            gridData.forEach((row, i) => row.push(i === 0 ? `Header ${row.length + 1}`: ''));
            renderTable();
        };
        const removeRow = () => { if (gridData.length > 2) { gridData.pop(); renderTable(); } };
        const removeCol = () => { if (gridData[0].length > 1) { gridData.forEach(row => row.pop()); renderTable(); } };
        
        (controls.querySelector('#tb-add-row') as HTMLElement).onclick = addRow;
        (controls.querySelector('#tb-add-col') as HTMLElement).onclick = addCol;
        (controls.querySelector('#tb-remove-row') as HTMLElement).onclick = removeRow;
        (controls.querySelector('#tb-remove-col') as HTMLElement).onclick = removeCol;
        
        insertBtn.onclick = () => {
            let tableHtml = '<table class="beautified-table"><thead><tr>';
            gridData[0].forEach(h => tableHtml += `<th>${h}</th>`);
            tableHtml += '</tr></thead><tbody>';
            gridData.slice(1).forEach(row => {
                tableHtml += '<tr>';
                row.forEach(cell => tableHtml += `<td>${cell}</td>`);
                tableHtml += '</tr>';
            });
            tableHtml += '</tbody></table><p></p>'; // Add paragraph for cursor positioning
            insertHtml(tableHtml);
            showToast('Table inserted!');
            closeModal();
        };

        renderTable();
    }, [closeModal, insertHtml, showToast]);

    return (
        <div ref={containerRef} className="table-tool-container">
            <h4>Table Editor</h4>
            <div id="tb-controls" className="table-tool-controls">
                <button id="tb-add-row">+ Add Row</button>
                <button id="tb-add-col">+ Add Column</button>
                <button id="tb-remove-row">- Remove Row</button>
                <button id="tb-remove-col">- Remove Column</button>
            </div>
            <div id="tb-wrapper" className="table-tool-wrapper"></div>
            <button className="insert-btn" id="tb-insert-btn">Insert Table</button>
        </div>
    );
};