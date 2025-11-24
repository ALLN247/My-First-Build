import React from 'react';

interface MarkdownViewerProps {
  content: string;
}

const MarkdownViewer: React.FC<MarkdownViewerProps> = ({ content }) => {
  // Split content by newlines
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  
  let tableBuffer: string[] = [];
  let inTable = false;

  const renderTable = (rows: string[], keyIndex: number) => {
    // Basic markdown table parser
    // Expects rows starting with |
    if (rows.length === 0) return null;

    return (
      <div key={`table-${keyIndex}`} className="my-6 overflow-x-auto border border-slate-200 rounded-lg shadow-sm">
        <table className="min-w-full divide-y divide-slate-200">
          <tbody className="bg-white divide-y divide-slate-200">
            {rows.map((row, rIdx) => {
              // Remove outer pipes if present and split
              const cells = row.replace(/^\||\|$/g, '').split('|');
              
              // Simple heuristic: First row or row with --- is header/separator
              if (row.includes('---')) return null;

              const isHeader = rIdx === 0;

              return (
                <tr key={rIdx} className={isHeader ? "bg-slate-50" : ""}>
                  {cells.map((cell, cIdx) => (
                    <td 
                      key={cIdx} 
                      className={`px-4 py-3 text-sm text-slate-700 border-r border-slate-100 last:border-r-0 ${isHeader ? 'font-bold text-slate-900' : ''}`}
                    >
                      {cell.trim()}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  const flushTable = (idx: number) => {
    if (tableBuffer.length > 0) {
      elements.push(renderTable(tableBuffer, idx));
      tableBuffer = [];
      inTable = false;
    }
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();

    // Skip empty lines unless they are breaking a table
    if (!trimmed) {
      if (inTable) flushTable(idx);
      elements.push(<div key={idx} className="h-3" />);
      return;
    }

    // Check for Table Row
    if (trimmed.startsWith('|')) {
      inTable = true;
      tableBuffer.push(trimmed);
      return;
    }

    // If we were in a table and hit a non-table line, flush it
    if (inTable) {
      flushTable(idx);
    }

    // Headers
    if (trimmed.startsWith('# ')) {
      elements.push(<h1 key={idx} className="text-3xl font-bold text-indigo-900 mt-8 mb-4">{trimmed.replace('# ', '')}</h1>);
    }
    else if (trimmed.startsWith('## ')) {
      elements.push(<h2 key={idx} className="text-2xl font-bold text-indigo-800 mt-6 mb-3 border-b border-indigo-100 pb-2">{trimmed.replace('## ', '')}</h2>);
    }
    else if (trimmed.startsWith('### ')) {
      elements.push(<h3 key={idx} className="text-xl font-semibold text-indigo-700 mt-5 mb-2">{trimmed.replace('### ', '')}</h3>);
    }
    // List items
    else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      elements.push(
        <div key={idx} className="flex items-start ml-4 mb-2">
          <span className="mr-2 text-indigo-500 mt-1.5 text-xs">●</span>
          <span className="text-slate-700 leading-relaxed">{parseBold(trimmed.substring(2))}</span>
        </div>
      );
    }
    // Numbered List (Simple detection)
    else if (/^\d+\.\s/.test(trimmed)) {
       elements.push(
         <div key={idx} className="ml-4 mb-2 font-medium text-slate-700 leading-relaxed">
           {parseBold(trimmed)}
         </div>
       );
    }
    // Standard Paragraph
    else {
      elements.push(
        <p key={idx} className="text-slate-700 leading-relaxed mb-2">
          {parseBold(trimmed)}
        </p>
      );
    }
  });

  // Final flush
  if (inTable) flushTable(lines.length);

  return (
    <div className="prose prose-slate max-w-none">
      {elements}
    </div>
  );
};

// Helper for bold text (**text**)
const parseBold = (text: string): React.ReactNode => {
  const parts = text.split('**');
  if (parts.length === 1) return text;
  
  return (
    <>
      {parts.map((part, i) => 
        i % 2 === 1 ? <strong key={i} className="font-bold text-slate-900">{part}</strong> : part
      )}
    </>
  );
};

export default MarkdownViewer;
