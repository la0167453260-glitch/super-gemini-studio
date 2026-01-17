/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect, useRef } from 'react';
// FIX: The module from the CDN provides Chart as a NAMED export, not a default one.
// Change the import from `import Chart from ...` to `import { Chart } from ...`
import { Chart } from 'chart.js/auto';

// Local type definition for chart types since they aren't exported from the UMD module
type ChartType = 'bar' | 'line' | 'pie' | 'doughnut' | 'radar';

interface ToolProps {
    showToast: (msg: string, type?: 'info' | 'error') => void;
    insertHtml: (html: string) => void;
    closeModal: () => void;
}

export const ChartTool: React.FC<ToolProps> = ({ showToast, insertHtml, closeModal }) => {
  const [rows, setRows] = useState(4);
  const [cols, setCols] = useState(2);
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [gridData, setGridData] = useState<string[][]>([
    ['Label', 'Value'],
    ['Category A', '12'],
    ['Category B', '19'],
    ['Category C', '5'],
  ]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  // Effect to handle grid resizing
  useEffect(() => {
    setGridData(currentData => {
      const newGrid = Array.from({ length: rows }, (_, r) => 
        Array.from({ length: cols }, (_, c) => 
          currentData[r]?.[c] || ''
        )
      );
      // Preserve header row if it exists
      if (currentData[0] && newGrid[0]) {
          for (let c = 0; c < Math.min(currentData[0].length, newGrid[0].length); c++) {
              newGrid[0][c] = currentData[0][c];
          }
      }
      return newGrid;
    });
  }, [rows, cols]);

  // Effect to render and update the chart
  useEffect(() => {
    if (!canvasRef.current) return;

    // Read colors from CSS variables to ensure consistency and readability
    const textColor = getComputedStyle(document.documentElement).getPropertyValue('--model-bubble-text').trim() || '#1d1d1f';
    const borderColor = getComputedStyle(document.documentElement).getPropertyValue('--border-color').trim() || '#d1d1d6';

    const headers = gridData[0] || [];
    const body = gridData.slice(1);
    
    const chartLabels = body.map(row => row[0] || '').filter(label => label);
    
    const chartDatasets = headers.slice(1).map((header, index) => ({
        label: header || `Dataset ${index + 1}`,
        data: body.map(row => parseFloat(row[index + 1]) || 0),
        backgroundColor: [
            'rgba(255, 99, 132, 0.6)',
            'rgba(54, 162, 235, 0.6)',
            'rgba(255, 206, 86, 0.6)',
            'rgba(75, 192, 192, 0.6)',
            'rgba(153, 102, 255, 0.6)',
            'rgba(255, 159, 64, 0.6)'
        ],
        borderColor: [
            'rgba(255, 99, 132, 1)',
            'rgba(54, 162, 235, 1)',
            'rgba(255, 206, 86, 1)',
            'rgba(75, 192, 192, 1)',
            'rgba(153, 102, 255, 1)',
            'rgba(255, 159, 64, 1)'
        ],
        borderWidth: 1
    }));

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    chartInstanceRef.current = new Chart(canvasRef.current, {
      type: chartType,
      data: {
        labels: chartLabels,
        datasets: chartDatasets,
      },
      options: {
        scales: {
          y: {
            beginAtZero: true,
            ticks: { color: textColor },
            grid: { color: borderColor },
          },
          x: {
            ticks: { color: textColor },
            grid: { color: borderColor },
          },
        },
        plugins: {
          legend: {
            labels: {
              color: textColor,
            },
          },
        },
        responsive: true,
        maintainAspectRatio: false,
      },
    });

    return () => {
      chartInstanceRef.current?.destroy();
    };
  }, [gridData, chartType]);

  const handleGridChange = (r: number, c: number, value: string) => {
    const newData = [...gridData.map(row => [...row])];
    newData[r][c] = value;
    setGridData(newData);
  };
  
  const handleInsert = () => {
      if (chartInstanceRef.current) {
          const imageUrl = chartInstanceRef.current.toBase64Image();
          const htmlToInsert = `<div contenteditable="false" style="padding: 10px; text-align: center;"><img src="${imageUrl}" alt="Chart" style="max-width: 100%; border: 1px solid #ccc;"/></div><p></p>`;
          insertHtml(htmlToInsert);
          showToast('Chart inserted!');
          closeModal();
      } else {
          showToast("Chart not ready for insertion.", "error");
      }
  }

  return (
    <div className="chart-tool-container">
      <h4>Chart Editor</h4>
      <div className="chart-tool-controls">
        <label>Rows: <input type="number" value={rows} onChange={e => setRows(Math.max(1, parseInt(e.target.value) || 1))} min="1"/></label>
        <label>Columns: <input type="number" value={cols} onChange={e => setCols(Math.max(1, parseInt(e.target.value) || 1))} min="1"/></label>
        <label>Chart Type: 
          <select value={chartType} onChange={e => setChartType(e.target.value as ChartType)}>
            <option value="bar">Bar</option>
            <option value="line">Line</option>
            <option value="pie">Pie</option>
            <option value="doughnut">Doughnut</option>
            <option value="radar">Radar</option>
          </select>
        </label>
      </div>

      <div className="chart-grid-wrapper">
          <table>
            <tbody>
              {gridData.map((row, rIndex) => (
                <tr key={rIndex}>
                  {row.map((cell, cIndex) => (
                    <td key={cIndex}>
                      <input
                        type="text"
                        value={cell}
                        onChange={(e) => handleGridChange(rIndex, cIndex, e.target.value)}
                        placeholder={rIndex === 0 ? `Header ${cIndex + 1}` : ''}
                        style={{ fontWeight: rIndex === 0 ? 'bold' : 'normal' }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
      </div>
      
      <div className="chart-preview-area">
        <h4>Live Preview</h4>
        <div className="chart-canvas-container">
            <canvas ref={canvasRef}></canvas>
        </div>
      </div>

      <button onClick={handleInsert} className="insert-btn">
        Insert Chart
      </button>
    </div>
  );
};