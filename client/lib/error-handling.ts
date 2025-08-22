/**
 * Comprehensive error handling utilities for robust application behavior
 */

import { toast } from '@/hooks/use-toast';

// Safe JSON stringify that handles circular references
function safeStringify(obj: any, space?: number): string {
  const seen = new WeakSet();
  return JSON.stringify(obj, (key, value) => {
    if (typeof value === 'object' && value !== null) {
      if (seen.has(value)) {
        return '[Circular Reference]';
      }
      seen.add(value);
    }
    if (typeof value === 'function') {
      return '[Function]';
    }
    if (value instanceof Error) {
      return {
        name: value.name,
        message: value.message,
        stack: value.stack
      };
    }
    return value;
  }, space);
}

// Error types for better categorization
export enum ErrorType {
  NETWORK = 'NETWORK',
  AUTHENTICATION = 'AUTHENTICATION',
  AUTHORIZATION = 'AUTHORIZATION',
  VALIDATION = 'VALIDATION',
  SERVER = 'SERVER',
  CLIENT = 'CLIENT',
  UNKNOWN = 'UNKNOWN'
}

export interface AppError {
  type: ErrorType;
  message: string;
  code?: string | number;
  details?: any;
  timestamp: Date;
  retryable: boolean;
}

// Network retry configuration
interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  backoffFactor: number;
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 10000,
  backoffFactor: 2
};

// Suppress ResizeObserver errors globally
function suppressResizeObserverErrors() {
  // Create a console filter for ResizeObserver warnings and retryable messages
  const originalError = console.error;
  const originalWarn = console.warn;

  console.error = (...args) => {
    const message = args[0];
    if (typeof message === 'string') {
      if (message.includes('ResizeObserver loop')) {
        console.debug('📏 ResizeObserver loop suppressed:', ...args);
        return;
      }
      if (message.includes('Retryable: false') ||
          message === 'Retryable: false') {
        console.debug('🔄 Retryable status message suppressed');
        return;
      }
    }
    originalError.apply(console, args);
  };

  console.warn = (...args) => {
    const message = args[0];
    if (typeof message === 'string') {
      if (message.includes('ResizeObserver loop')) {
        console.debug('📏 ResizeObserver warning suppressed:', ...args);
        return;
      }
      if (message.includes('Retryable: false')) {
        console.debug('🔄 Retryable warning suppressed');
        return;
      }
    }
    originalWarn.apply(console, args);
  };

  // Add a global handler for ResizeObserver errors
  if (typeof window !== 'undefined' && window.ResizeObserver) {
    const OriginalResizeObserver = window.ResizeObserver;
    window.ResizeObserver = class extends OriginalResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        super((entries, observer) => {
          try {
            callback(entries, observer);
          } catch (error) {
            console.debug('📏 ResizeObserver callback error suppressed:', error);
          }
        });
      }
    };
  }
}

// Global error handler for unhandled promise rejections
export function setupGlobalErrorHandlers() {
  // Suppress ResizeObserver errors first
  suppressResizeObserverErrors();
  // Handle unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    console.error('🚨 Unhandled promise rejection:', event.reason);

    // Skip null or undefined rejections
    if (event.reason === null || event.reason === undefined) {
      console.warn('⚠️ Null/undefined promise rejection caught, skipping notification');
      event.preventDefault();
      return;
    }

    // Handle timeout errors gracefully
    const reason = event.reason;
    const isTimeoutError = (reason instanceof Error &&
                           (reason.message.includes('timeout') ||
                            reason.message.includes('Request timeout') ||
                            reason.name === 'TimeoutError' ||
                            reason.name === 'AbortError')) ||
                          (typeof reason === 'string' && reason.includes('timeout'));

    if (isTimeoutError) {
      console.warn('⏱️ Promise timeout handled gracefully');
      event.preventDefault();
      return; // Don't create error notifications for timeouts
    }

    // Handle ResizeObserver errors
    const reasonMessage = reason?.message || reason?.toString() || '';
    if (reasonMessage.includes('ResizeObserver')) {
      console.debug('📏 ResizeObserver promise rejection ignored (harmless)');
      event.preventDefault();
      return;
    }

    const error = createAppError(
      ErrorType.CLIENT,
      'Une erreur inattendue s\'est produite',
      {
        originalError: reason instanceof Error ? {
          name: reason.name,
          message: reason.message,
          stack: reason.stack
        } : reason
      }
    );

    handleError(error, { silent: true });
    event.preventDefault();
  });

  // Handle global JavaScript errors
  window.addEventListener('error', (event) => {
    console.error('🚨 Global JavaScript error:', event.error);

    // Don't show intrusive errors for timeout issues
    const isTimeoutError = event.error?.message?.includes('timeout') ||
                          event.error?.message?.includes('Request timeout') ||
                          event.error?.name === 'TimeoutError';

    if (isTimeoutError) {
      console.warn('⏱️ Request timeout handled gracefully');
      return; // Don't create error notifications for timeouts
    }

    // Skip null errors or errors without meaningful information
    if (!event.error || (event.error === null)) {
      console.warn('⚠️ Null or empty error caught, skipping notification');
      return;
    }

    // Skip ResizeObserver errors as they're usually harmless
    const errorMessage = event.error?.message || '';
    if (errorMessage.includes('ResizeObserver loop') ||
        errorMessage.includes('ResizeObserver') ||
        event.error?.name === 'ResizeObserverError') {
      console.debug('📏 ResizeObserver error ignored (harmless)');
      return;
    }

    const error = createAppError(
      ErrorType.CLIENT,
      'Erreur JavaScript détectée',
      {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        error: event.error ? {
          name: event.error.name,
          message: event.error.message,
          stack: event.error.stack
        } : null
      }
    );

    handleError(error, { silent: true });
  });

  // Handle network connectivity changes
  window.addEventListener('online', () => {
    toast({
      title: '✅ Connexion rétablie',
      description: 'Vous êtes de nouveau en ligne',
      duration: 3000
    });
  });

  window.addEventListener('offline', () => {
    toast({
      title: '⚠️ Connexion perdue',
      description: 'Vérifiez votre connexion internet',
      variant: 'destructive',
      duration: 5000
    });
  });
}

// Create standardized app errors
export function createAppError(
  type: ErrorType,
  message: string,
  details?: any,
  retryable: boolean = false
): AppError {
  return {
    type,
    message,
    details,
    timestamp: new Date(),
    retryable
  };
}

// Parse and categorize errors from different sources
export function parseError(error: any): AppError {
  // Prisma/Database errors
  if (error.message && (error.message.includes('PrismaClient') ||
                       error.message.includes('database server') ||
                       error.code === 'P1001')) {
    console.debug('🗄️ Database error handled gracefully (fallback mode active)');
    return createAppError(
      ErrorType.SERVER,
      'Service temporairement en mode dégradé',
      { code: error.code || 'DB_ERROR' },
      false // Not retryable in this context
    );
  }

  // Network errors
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return createAppError(
      ErrorType.NETWORK,
      'Problème de connexion réseau',
      { originalError: error },
      true
    );
  }

  // HTTP errors
  if (error.status) {
    switch (error.status) {
      case 401:
        return createAppError(
          ErrorType.AUTHENTICATION,
          'Session expirée, veuillez vous reconnecter',
          { status: error.status }
        );
      case 403:
        return createAppError(
          ErrorType.AUTHORIZATION,
          'Accès non autorisé',
          { status: error.status }
        );
      case 404:
        return createAppError(
          ErrorType.CLIENT,
          'Ressource non trouvée',
          { status: error.status }
        );
      case 422:
        return createAppError(
          ErrorType.VALIDATION,
          'Données invalides',
          { status: error.status, details: error.details }
        );
      case 429:
        return createAppError(
          ErrorType.SERVER,
          'Trop de requêtes, veuillez patienter',
          { status: error.status },
          true
        );
      case 500:
      case 502:
      case 503:
      case 504:
        return createAppError(
          ErrorType.SERVER,
          'Problème temporaire du serveur',
          { status: error.status },
          true
        );
      default:
        return createAppError(
          ErrorType.UNKNOWN,
          error.message || 'Erreur inconnue',
          { status: error.status }
        );
    }
  }

  // Validation errors
  if (error.name === 'ValidationError' || error.code === 'VALIDATION_ERROR') {
    return createAppError(
      ErrorType.VALIDATION,
      error.message || 'Erreur de validation',
      { originalError: error }
    );
  }

  // Default fallback
  return createAppError(
    ErrorType.UNKNOWN,
    error.message || 'Une erreur inattendue s\'est produite',
    { originalError: error }
  );
}

// Enhanced fetch with automatic retry and error handling
export async function safeFetch(
  url: string,
  options: RequestInit = {},
  retryConfig: Partial<RetryConfig> = {}
): Promise<Response> {
  const config = { ...DEFAULT_RETRY_CONFIG, ...retryConfig };
  let lastError: Error;

  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    let timeoutId: NodeJS.Timeout | null = null;
    let abortController: AbortController | null = null;

    try {
      // Create abort controller for timeout handling
      abortController = new AbortController();
      const existingSignal = options.signal;

      // Set timeout (increase to 60 seconds for better reliability)
      timeoutId = setTimeout(() => {
        abortController?.abort();
      }, 60000);

      // Combine signals if there's an existing one
      let signal = abortController.signal;
      if (existingSignal) {
        // If there's already a signal, we need to handle both
        signal = existingSignal;
      }

      const response = await fetch(url, {
        ...options,
        signal
      });

      // Clear timeout on successful response
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }

      // If response is ok or not retryable error, return it
      if (response.ok || !isRetryableStatus(response.status)) {
        return response;
      }

      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    } catch (error) {
      // Always clear timeout on error
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }

      lastError = error as Error;

      // Handle AbortError specifically
      if (error instanceof Error && error.name === 'AbortError') {
        lastError = new Error('Request timeout');
      }
      
      // Don't retry on last attempt or non-retryable errors
      if (attempt === config.maxRetries || !isRetryableError(error)) {
        break;
      }

      // Calculate delay with exponential backoff
      const delay = Math.min(
        config.baseDelay * Math.pow(config.backoffFactor, attempt),
        config.maxDelay
      );

      console.warn(`🔄 Retrying request (${attempt + 1}/${config.maxRetries}) after ${delay}ms:`, url);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError!;
}

// Check if HTTP status is retryable
function isRetryableStatus(status: number): boolean {
  return [408, 429, 500, 502, 503, 504].includes(status);
}

// Check if error is retryable
function isRetryableError(error: any): boolean {
  return (
    error.name === 'TypeError' || // Network errors
    error.message.includes('fetch') ||
    error.message.includes('timeout') ||
    error.message.includes('Failed to fetch')
  );
}

// Enhanced error handling with user feedback
export function handleError(
  error: AppError | Error | any,
  options: { 
    silent?: boolean; 
    showToast?: boolean; 
    logToConsole?: boolean;
    redirect?: string;
  } = {}
) {
  const {
    silent = false,
    showToast = true,
    logToConsole = true,
    redirect
  } = options;

  const appError = error instanceof Error ? parseError(error) : error;

  // Log to console for debugging
  if (logToConsole) {
    console.group(`🚨 Error Handled [${appError.type}]`);
    console.error('Message:', appError.message);
    console.error('Details:', appError.details);
    console.error('Timestamp:', appError.timestamp);
    console.error('Retryable:', appError.retryable);
    console.groupEnd();
  }

  // Store in localStorage for debugging
  try {
    const errorLog = JSON.parse(localStorage.getItem('app_error_log') || '[]');

    // Safely serialize the error
    const serializableError = {
      type: appError.type,
      message: appError.message,
      timestamp: appError.timestamp.toISOString(),
      retryable: appError.retryable,
      url: window.location.href,
      userAgent: navigator.userAgent,
      details: appError.details ? safeStringify(appError.details) : null
    };

    errorLog.push(serializableError);

    // Keep only last 50 errors
    const recentErrors = errorLog.slice(-50);
    localStorage.setItem('app_error_log', JSON.stringify(recentErrors));
  } catch (e) {
    console.warn('Failed to store error in localStorage:', e);
  }

  // Show user feedback
  if (!silent && showToast) {
    const variant = appError.type === ErrorType.AUTHENTICATION ? 'destructive' : 'default';
    
    toast({
      title: getErrorTitle(appError.type),
      description: appError.message,
      variant,
      duration: appError.type === ErrorType.NETWORK ? 5000 : 4000
    });
  }

  // Handle special cases
  if (appError.type === ErrorType.AUTHENTICATION && redirect !== false) {
    // Redirect to login after a short delay
    setTimeout(() => {
      window.location.href = redirect || '/login';
    }, 2000);
  }

  return appError;
}

// Get user-friendly error titles
function getErrorTitle(type: ErrorType): string {
  switch (type) {
    case ErrorType.NETWORK:
      return '🌐 Problème de connexion';
    case ErrorType.AUTHENTICATION:
      return '🔐 Session expirée';
    case ErrorType.AUTHORIZATION:
      return '🚫 Accès refusé';
    case ErrorType.VALIDATION:
      return '📝 Données invalides';
    case ErrorType.SERVER:
      return '⚙️ Problème serveur';
    case ErrorType.CLIENT:
      return '💻 Erreur application';
    default:
      return '⚠️ Erreur';
  }
}

// Async function wrapper with error handling
export function withErrorHandling<T extends any[], R>(
  fn: (...args: T) => Promise<R>,
  options: { 
    fallback?: R; 
    silent?: boolean;
    retryable?: boolean;
  } = {}
) {
  return async (...args: T): Promise<R | undefined> => {
    try {
      return await fn(...args);
    } catch (error) {
      const appError = parseError(error);
      handleError(appError, { silent: options.silent });
      
      if (options.fallback !== undefined) {
        return options.fallback;
      }
      
      return undefined;
    }
  };
}

// React hook for safe async operations
export function useSafeAsync() {
  return {
    safeCall: <T>(promise: Promise<T>, fallback?: T) => 
      withErrorHandling(() => promise, { fallback })(),
    
    safeFetch: (url: string, options?: RequestInit) => 
      safeFetch(url, options).catch(error => {
        handleError(parseError(error));
        throw error;
      })
  };
}

// Service health checker
export class HealthChecker {
  private static instance: HealthChecker;
  private healthStatus = new Map<string, boolean>();
  private checkInterval = 30000; // 30 seconds

  static getInstance(): HealthChecker {
    if (!HealthChecker.instance) {
      HealthChecker.instance = new HealthChecker();
    }
    return HealthChecker.instance;
  }

  startHealthChecks() {
    setInterval(() => {
      this.checkApiHealth();
    }, this.checkInterval);
  }

  private async checkApiHealth() {
    try {
      const response = await safeFetch('/api/ping', {}, { maxRetries: 1 });
      this.healthStatus.set('api', response.ok);
    } catch (error) {
      this.healthStatus.set('api', false);
      console.warn('API health check failed:', error);
    }
  }

  isHealthy(service: string): boolean {
    return this.healthStatus.get(service) ?? false;
  }

  getHealthStatus(): Record<string, boolean> {
    return Object.fromEntries(this.healthStatus);
  }
}

export default {
  setupGlobalErrorHandlers,
  createAppError,
  parseError,
  handleError,
  safeFetch,
  withErrorHandling,
  useSafeAsync,
  HealthChecker
};
