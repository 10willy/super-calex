import React, { Component, ReactNode, Suspense } from 'react';
import { Loader2, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ErrorBoundary from './ErrorBoundary';

// Loading fallback component
export const LoadingFallback: React.FC<{ message?: string }> = ({ 
  message = 'Chargement...' 
}) => (
  <div className="flex items-center justify-center p-8">
    <div className="flex items-center space-x-3">
      <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
      <span className="text-sm text-gray-600">{message}</span>
    </div>
  </div>
);

// Error fallback component
export const ErrorFallback: React.FC<{ 
  error?: Error; 
  onRetry?: () => void;
  message?: string;
}> = ({ 
  error, 
  onRetry,
  message = 'Une erreur s\'est produite'
}) => (
  <div className="flex items-center justify-center p-8">
    <div className="text-center space-y-4 max-w-md">
      <div className="flex justify-center">
        <div className="p-3 bg-red-100 rounded-full">
          <AlertTriangle className="h-6 w-6 text-red-600" />
        </div>
      </div>
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">{message}</h3>
        {error && (
          <p className="text-sm text-gray-600 mb-4">
            {error.message}
          </p>
        )}
      </div>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Réessayer
        </Button>
      )}
    </div>
  </div>
);

// Safe component wrapper that handles loading, errors, and empty states
interface SafeComponentProps {
  children: ReactNode;
  loading?: boolean;
  error?: Error | null;
  empty?: boolean;
  onRetry?: () => void;
  loadingMessage?: string;
  errorMessage?: string;
  emptyMessage?: string;
  emptyIcon?: ReactNode;
  level?: 'page' | 'component' | 'critical';
}

export const SafeComponent: React.FC<SafeComponentProps> = ({
  children,
  loading = false,
  error = null,
  empty = false,
  onRetry,
  loadingMessage,
  errorMessage,
  emptyMessage = 'Aucune donnée disponible',
  emptyIcon,
  level = 'component'
}) => {
  if (loading) {
    return <LoadingFallback message={loadingMessage} />;
  }

  if (error) {
    return (
      <ErrorFallback 
        error={error} 
        onRetry={onRetry}
        message={errorMessage}
      />
    );
  }

  if (empty) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center space-y-3">
          {emptyIcon && (
            <div className="flex justify-center text-gray-400">
              {emptyIcon}
            </div>
          )}
          <p className="text-gray-600">{emptyMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary level={level}>
      <Suspense fallback={<LoadingFallback />}>
        {children}
      </Suspense>
    </ErrorBoundary>
  );
};

// Higher-order component for safe rendering
export function withSafeRender<T extends object>(
  Component: React.ComponentType<T>,
  options: {
    level?: 'page' | 'component' | 'critical';
    loadingMessage?: string;
    errorMessage?: string;
  } = {}
) {
  const SafeRenderedComponent = (props: T) => (
    <SafeComponent level={options.level}>
      <Component {...props} />
    </SafeComponent>
  );

  SafeRenderedComponent.displayName = `withSafeRender(${Component.displayName || Component.name})`;
  return SafeRenderedComponent;
}

// Safe async component for lazy-loaded components
export function SafeAsyncComponent<T extends object>(
  componentLoader: () => Promise<{ default: React.ComponentType<T> }>,
  fallback?: ReactNode
) {
  const LazyComponent = React.lazy(componentLoader);
  
  return (props: T) => (
    <ErrorBoundary level="component">
      <Suspense fallback={fallback || <LoadingFallback />}>
        <LazyComponent {...props} />
      </Suspense>
    </ErrorBoundary>
  );
}

// Hook for safe state management
export function useSafeState<T>(
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void, Error | null] {
  const [state, setState] = React.useState<T>(initialValue);
  const [error, setError] = React.useState<Error | null>(null);

  const safeSetState = React.useCallback((value: T | ((prev: T) => T)) => {
    try {
      setError(null);
      setState(value);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
      console.error('State update error:', error);
    }
  }, []);

  return [state, safeSetState, error];
}

// Hook for safe effects with cleanup
export function useSafeEffect(
  effect: () => void | (() => void),
  deps?: React.DependencyList
) {
  React.useEffect(() => {
    try {
      const cleanup = effect();
      return () => {
        try {
          if (cleanup && typeof cleanup === 'function') {
            cleanup();
          }
        } catch (err) {
          console.error('Effect cleanup error:', err);
        }
      };
    } catch (err) {
      console.error('Effect error:', err);
    }
  }, deps);
}

// Safe memo wrapper
export function safeMemo<T extends object>(
  Component: React.ComponentType<T>,
  compare?: (prevProps: T, nextProps: T) => boolean
) {
  return React.memo((props: T) => {
    try {
      return <Component {...props} />;
    } catch (error) {
      console.error('Memo component render error:', error);
      return (
        <ErrorFallback 
          error={error instanceof Error ? error : new Error(String(error))}
          message="Erreur de rendu du composant"
        />
      );
    }
  }, compare);
}

// Safe callback wrapper
export function useSafeCallback<T extends (...args: any[]) => any>(
  callback: T,
  deps: React.DependencyList
): T {
  return React.useCallback(((...args: any[]) => {
    try {
      return callback(...args);
    } catch (error) {
      console.error('Callback error:', error);
      // Return undefined or handle error appropriately
      return undefined;
    }
  }) as T, deps);
}

// Component that validates props before rendering
interface ValidatedComponentProps<T> {
  data: T;
  validator: (data: T) => boolean;
  children: (data: T) => ReactNode;
  fallback?: ReactNode;
}

export function ValidatedComponent<T>({
  data,
  validator,
  children,
  fallback = <ErrorFallback message="Données invalides" />
}: ValidatedComponentProps<T>) {
  try {
    if (!validator(data)) {
      return <>{fallback}</>;
    }
    return <>{children(data)}</>;
  } catch (error) {
    console.error('Validation error:', error);
    return <>{fallback}</>;
  }
}

export default {
  SafeComponent,
  SafeAsyncComponent,
  LoadingFallback,
  ErrorFallback,
  withSafeRender,
  useSafeState,
  useSafeEffect,
  safeMemo,
  useSafeCallback,
  ValidatedComponent
};
