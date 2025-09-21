import React from 'react';
import clsx from 'clsx';

const LoadingSpinner = ({ 
  size = 'md', 
  color = 'primary', 
  className = '',
  label = 'Loading...'
}) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16'
  };

  const colorClasses = {
    primary: 'border-primary-600',
    secondary: 'border-secondary-600',
    white: 'border-white',
    gray: 'border-gray-600'
  };

  return (
    <div className={clsx('flex items-center justify-center', className)} role="status" aria-label={label}>
      <div
        className={clsx(
          'animate-spin rounded-full border-2 border-gray-300',
          `border-t-2`,
          sizeClasses[size],
          colorClasses[color]
        )}
      />
      {label && (
        <span className="sr-only">{label}</span>
      )}
    </div>
  );
};

export default LoadingSpinner;