/**
 * Application monitoring and health check service
 * Ensures the application remains stable and recovers from issues automatically
 */

export interface HealthMetrics {
  memoryUsage: number;
  performanceScore: number;
  errorCount: number;
  lastHealthCheck: Date;
  apiStatus: 'healthy' | 'degraded' | 'down';
  authStatus: 'authenticated' | 'expired' | 'missing';
}

export class ApplicationMonitor {
  private static instance: ApplicationMonitor;
  private healthMetrics: HealthMetrics;
  private monitoringInterval: NodeJS.Timeout | null = null;
  private healthCheckInterval = 30000; // 30 seconds
  private errorThreshold = 10; // Max errors per minute
  private errorCount = 0;
  private lastErrorReset = Date.now();

  private constructor() {
    this.healthMetrics = {
      memoryUsage: 0,
      performanceScore: 100,
      errorCount: 0,
      lastHealthCheck: new Date(),
      apiStatus: 'healthy',
      authStatus: 'missing'
    };
  }

  static getInstance(): ApplicationMonitor {
    if (!ApplicationMonitor.instance) {
      ApplicationMonitor.instance = new ApplicationMonitor();
    }
    return ApplicationMonitor.instance;
  }

  startMonitoring(): void {
    console.log('🔍 Starting application monitoring...');
    
    this.monitoringInterval = setInterval(() => {
      this.performHealthCheck();
    }, this.healthCheckInterval);

    // Initial health check
    this.performHealthCheck();

    // Monitor for memory leaks
    this.monitorMemoryUsage();

    // Monitor for unhandled errors
    this.setupErrorMonitoring();
  }

  stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }

  private async performHealthCheck(): Promise<void> {
    try {
      // Check API health
      await this.checkApiHealth();
      
      // Check authentication status
      this.checkAuthStatus();
      
      // Check memory usage
      this.checkMemoryUsage();
      
      // Check performance
      this.checkPerformance();
      
      // Update last health check time
      this.healthMetrics.lastHealthCheck = new Date();
      
      // Log health status if issues detected
      if (this.healthMetrics.apiStatus !== 'healthy' || 
          this.healthMetrics.authStatus === 'expired' ||
          this.healthMetrics.memoryUsage > 80) {
        console.warn('⚠️ Health check detected issues:', this.healthMetrics);
      }

    } catch (error) {
      console.error('🚨 Health check failed:', error);
    }
  }

  private async checkApiHealth(): Promise<void> {
    try {
      const startTime = Date.now();
      const response = await fetch('/api/ping', {
        method: 'GET',
        signal: AbortSignal.timeout(5000) // 5 second timeout
      });

      const responseTime = Date.now() - startTime;

      if (response.ok) {
        this.healthMetrics.apiStatus = responseTime > 2000 ? 'degraded' : 'healthy';
      } else {
        this.healthMetrics.apiStatus = 'degraded';
      }
    } catch (error) {
      this.healthMetrics.apiStatus = 'down';
      console.warn('API health check failed:', error);
    }
  }

  private checkAuthStatus(): void {
    try {
      const token = localStorage.getItem('auth_token');
      const user = localStorage.getItem('auth_user');

      if (!token || !user) {
        this.healthMetrics.authStatus = 'missing';
        return;
      }

      // Simple token validation (check if it's not expired)
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const expirationTime = payload.exp * 1000; // Convert to milliseconds
        
        if (Date.now() > expirationTime) {
          this.healthMetrics.authStatus = 'expired';
          // Auto-logout on expired token
          this.handleExpiredAuth();
        } else {
          this.healthMetrics.authStatus = 'authenticated';
        }
      } catch (tokenError) {
        this.healthMetrics.authStatus = 'expired';
      }
    } catch (error) {
      console.error('Auth status check failed:', error);
      this.healthMetrics.authStatus = 'missing';
    }
  }

  private checkMemoryUsage(): void {
    try {
      if ('memory' in performance) {
        const memInfo = (performance as any).memory;
        const usedPercent = (memInfo.usedJSHeapSize / memInfo.jsHeapSizeLimit) * 100;
        this.healthMetrics.memoryUsage = Math.round(usedPercent);

        // Warn about high memory usage
        if (usedPercent > 80) {
          console.warn(`⚠️ High memory usage detected: ${usedPercent.toFixed(1)}%`);
          this.triggerMemoryCleanup();
        }
      }
    } catch (error) {
      console.error('Memory check failed:', error);
    }
  }

  private checkPerformance(): void {
    try {
      // Get performance metrics
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      
      if (navigation) {
        const loadTime = navigation.loadEventEnd - navigation.loadEventStart;
        const domContentLoaded = navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart;
        
        // Calculate performance score (0-100)
        let score = 100;
        if (loadTime > 3000) score -= 30; // Penalize slow loading
        if (domContentLoaded > 1500) score -= 20; // Penalize slow DOM
        
        this.healthMetrics.performanceScore = Math.max(0, score);
      }
    } catch (error) {
      console.error('Performance check failed:', error);
    }
  }

  private setupErrorMonitoring(): void {
    // Track JavaScript errors
    window.addEventListener('error', (event) => {
      this.recordError('JavaScript Error', event.error);
    });

    // Track unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.recordError('Unhandled Promise Rejection', event.reason);
    });
  }

  private recordError(type: string, error: any): void {
    const now = Date.now();
    
    // Reset error count every minute
    if (now - this.lastErrorReset > 60000) {
      this.errorCount = 0;
      this.lastErrorReset = now;
    }

    this.errorCount++;
    this.healthMetrics.errorCount = this.errorCount;

    console.error(`🚨 ${type}:`, error);

    // If error threshold exceeded, trigger recovery
    if (this.errorCount > this.errorThreshold) {
      console.error('🚨 Error threshold exceeded, triggering recovery...');
      this.triggerRecovery();
    }
  }

  private monitorMemoryUsage(): void {
    // Monitor for memory leaks by checking DOM node count
    setInterval(() => {
      const nodeCount = document.getElementsByTagName('*').length;
      
      // Store baseline on first check
      if (!this.hasOwnProperty('baselineNodeCount')) {
        (this as any).baselineNodeCount = nodeCount;
        return;
      }

      // Check if node count has grown significantly
      const growth = nodeCount - (this as any).baselineNodeCount;
      if (growth > 1000) { // Arbitrary threshold
        console.warn(`⚠️ Potential memory leak detected: DOM nodes increased by ${growth}`);
      }
    }, 60000); // Check every minute
  }

  private triggerMemoryCleanup(): void {
    try {
      // Force garbage collection if available
      if ('gc' in window) {
        (window as any).gc();
      }

      // Clear unused images and resources
      this.cleanupResources();

      console.log('🧹 Memory cleanup triggered');
    } catch (error) {
      console.error('Memory cleanup failed:', error);
    }
  }

  private cleanupResources(): void {
    // Remove unused images from DOM
    const images = document.querySelectorAll('img');
    images.forEach(img => {
      if (!img.complete || img.naturalWidth === 0) {
        img.remove();
      }
    });

    // Clear old error logs from localStorage
    try {
      const errors = JSON.parse(localStorage.getItem('app_errors') || '[]');
      if (errors.length > 50) {
        localStorage.setItem('app_errors', JSON.stringify(errors.slice(-25)));
      }
    } catch (error) {
      console.warn('Failed to cleanup error logs:', error);
    }
  }

  private handleExpiredAuth(): void {
    try {
      // Clear expired auth data
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      
      // Redirect to login page after a short delay
      setTimeout(() => {
        window.location.href = '/login';
      }, 2000);
      
      console.log('🔐 Expired authentication detected, redirecting to login...');
    } catch (error) {
      console.error('Failed to handle expired auth:', error);
    }
  }

  private triggerRecovery(): void {
    console.log('🔄 Triggering application recovery...');
    
    try {
      // Clear any problematic cached data
      sessionStorage.clear();
      
      // Reset error count
      this.errorCount = 0;
      this.healthMetrics.errorCount = 0;
      
      // Force page reload as last resort
      setTimeout(() => {
        if (this.errorCount > this.errorThreshold / 2) {
          console.log('🔄 Forcing page reload for recovery...');
          window.location.reload();
        }
      }, 5000);
      
    } catch (error) {
      console.error('Recovery failed:', error);
      // Force reload if recovery fails
      window.location.reload();
    }
  }

  getHealthMetrics(): HealthMetrics {
    return { ...this.healthMetrics };
  }

  getHealthStatus(): 'healthy' | 'warning' | 'critical' {
    const metrics = this.healthMetrics;
    
    if (metrics.apiStatus === 'down' || 
        metrics.errorCount > this.errorThreshold ||
        metrics.memoryUsage > 90) {
      return 'critical';
    }
    
    if (metrics.apiStatus === 'degraded' || 
        metrics.authStatus === 'expired' ||
        metrics.memoryUsage > 70 ||
        metrics.performanceScore < 50) {
      return 'warning';
    }
    
    return 'healthy';
  }

  // Method to manually trigger health check
  async checkHealth(): Promise<HealthMetrics> {
    await this.performHealthCheck();
    return this.getHealthMetrics();
  }
}

// Initialize monitoring when module is loaded
export const appMonitor = ApplicationMonitor.getInstance();

// Auto-start monitoring
if (typeof window !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    appMonitor.startMonitoring();
  });
}

export default ApplicationMonitor;
