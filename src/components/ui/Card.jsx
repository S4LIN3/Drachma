import React from 'react';

/**
 * Card — --bg-surface, 10px radius, no border, shadow only if floating.
 */
export function Card({ floating = false, padding = 'md', className = '', children, ...props }) {
  const padClass = padding === 'sm' ? 'p-4' : padding === 'lg' ? 'p-6' : padding === 'none' ? '' : 'p-5';
  return (
    <div
      className={`bg-surface rounded-lg ${floating ? 'shadow-overlay' : ''} ${padClass} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
