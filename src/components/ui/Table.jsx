import React from 'react';

export function Table({ children, className = '' }) {
  return (
    <div className={`w-full overflow-x-auto rounded-sm bg-surface ${className}`}>
      <table className="w-full border-collapse text-left">{children}</table>
    </div>
  );
}

export function TableHead({ children }) {
  return (
    <thead>
      <tr className="border-b border-hairline text-micro uppercase text-ink-tertiary">
        {children}
      </tr>
    </thead>
  );
}

export function TableHeaderCell({ align = 'left', className = '', children }) {
  const alignClass = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';
  return (
    <th className={`h-11 px-3 font-medium whitespace-nowrap ${alignClass} ${className}`}>
      {children}
    </th>
  );
}

export function TableRow({ selected = false, className = '', children, ...props }) {
  return (
    <tr
      className={`h-11 border-b border-hairline last:border-b-0 transition-colors ${
        selected ? 'bg-brand-tint' : 'hover:bg-sunken'
      } ${className}`}
      {...props}
    >
      {children}
    </tr>
  );
}

export function TableCell({ align = 'left', className = '', children }) {
  const alignClass = align === 'right' ? 'text-right tabular-nums' : align === 'center' ? 'text-center' : 'text-left';
  return (
    <td className={`px-3 py-2 text-body font-normal text-ink-primary ${alignClass} ${className}`}>
      {children}
    </td>
  );
}
