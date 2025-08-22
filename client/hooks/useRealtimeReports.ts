import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/lib/auth';

interface ReportsData {
  overview: any;
  patients: any;
  consultations: any;
  workflow: any;
  financial: any;
  performance: any;
  recentActivity: any[];
}

interface UseRealtimeReportsOptions {
  refreshInterval?: number; // milliseconds
  autoRefresh?: boolean;
  onError?: (error: string) => void;
  onUpdate?: (data: ReportsData) => void;
}

interface UseRealtimeReportsReturn {
  data: ReportsData | null;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  isAutoRefresh: boolean;
  setAutoRefresh: (enabled: boolean) => void;
  refresh: () => Promise<void>;
  getSpecificReport: (reportType: string) => Promise<any>;
  getActivityFeed: () => Promise<any[]>;
}

export function useRealtimeReports(options: UseRealtimeReportsOptions = {}): UseRealtimeReportsReturn {
  const {
    refreshInterval = 30000, // 30 seconds default
    autoRefresh: initialAutoRefresh = true,
    onError,
    onUpdate
  } = options;

  const { token } = useAuth();
  const [data, setData] = useState<ReportsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isAutoRefresh, setIsAutoRefresh] = useState(initialAutoRefresh);
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialLoad = useRef(true);

  const fetchReports = useCallback(async (): Promise<void> => {
    if (!token) return;

    try {
      if (isInitialLoad.current) {
        setIsLoading(true);
      }

      const response = await fetch('/api/reports', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setData(result.data);
          setLastUpdated(new Date(result.lastUpdated || Date.now()));
          setError(null);
          
          // Call onUpdate callback if provided
          if (onUpdate) {
            onUpdate(result.data);
          }
        } else {
          const errorMsg = 'Erreur lors du chargement des rapports';
          setError(errorMsg);
          if (onError) onError(errorMsg);
        }
      } else {
        const errorMsg = `Erreur HTTP ${response.status}: Impossible de charger les rapports`;
        setError(errorMsg);
        if (onError) onError(errorMsg);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
      const errorMsg = 'Erreur de connexion lors du chargement des rapports';
      setError(errorMsg);
      if (onError) onError(errorMsg);
    } finally {
      setIsLoading(false);
      isInitialLoad.current = false;
    }
  }, [token, onError, onUpdate]);

  const getSpecificReport = useCallback(async (reportType: string): Promise<any> => {
    if (!token) throw new Error('Token d\'authentification manquant');

    try {
      const response = await fetch(`/api/reports/${reportType}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          return result.data;
        } else {
          throw new Error(result.error || 'Erreur lors du chargement du rapport');
        }
      } else {
        throw new Error(`Erreur HTTP ${response.status}`);
      }
    } catch (error) {
      console.error(`Error fetching ${reportType} report:`, error);
      throw error;
    }
  }, [token]);

  const getActivityFeed = useCallback(async (): Promise<any[]> => {
    if (!token) throw new Error('Token d\'authentification manquant');

    try {
      const response = await fetch('/api/reports/activity', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          return result.data;
        } else {
          throw new Error(result.error || 'Erreur lors du chargement du flux d\'activité');
        }
      } else {
        throw new Error(`Erreur HTTP ${response.status}`);
      }
    } catch (error) {
      console.error('Error fetching activity feed:', error);
      throw error;
    }
  }, [token]);

  const refresh = useCallback(async (): Promise<void> => {
    await fetchReports();
  }, [fetchReports]);

  const setAutoRefresh = useCallback((enabled: boolean) => {
    setIsAutoRefresh(enabled);
  }, []);

  // Initial data fetch
  useEffect(() => {
    if (token) {
      fetchReports();
    }
  }, [token, fetchReports]);

  // Auto-refresh setup
  useEffect(() => {
    if (!isAutoRefresh || !token) {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
      return;
    }

    // Clear any existing interval
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
    }

    // Set up new interval
    refreshIntervalRef.current = setInterval(() => {
      fetchReports();
    }, refreshInterval);

    // Cleanup function
    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
    };
  }, [isAutoRefresh, token, refreshInterval, fetchReports]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, []);

  return {
    data,
    isLoading,
    error,
    lastUpdated,
    isAutoRefresh,
    setAutoRefresh,
    refresh,
    getSpecificReport,
    getActivityFeed
  };
}

// Custom hook for activity monitoring with real-time updates
export function useActivityMonitor(options: { refreshInterval?: number } = {}) {
  const { refreshInterval = 10000 } = options; // 10 seconds for activity
  const { token } = useAuth();
  const [activities, setActivities] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActivity = useCallback(async () => {
    if (!token) return;

    try {
      const response = await fetch('/api/reports/activity', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setActivities(result.data);
          setError(null);
        }
      }
    } catch (error) {
      console.error('Error fetching activity:', error);
      setError('Erreur lors du chargement des activités');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchActivity();
    const interval = setInterval(fetchActivity, refreshInterval);
    return () => clearInterval(interval);
  }, [fetchActivity, refreshInterval]);

  return { activities, isLoading, error, refresh: fetchActivity };
}

// Custom hook for dashboard statistics with caching
export function useDashboardStats() {
  const { token } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const cacheTimeRef = useRef<Date | null>(null);
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache

  const fetchStats = useCallback(async (forceRefresh = false) => {
    if (!token) return;

    // Check cache
    if (!forceRefresh && cacheTimeRef.current) {
      const timeSinceCache = Date.now() - cacheTimeRef.current.getTime();
      if (timeSinceCache < CACHE_DURATION) {
        return; // Use cached data
      }
    }

    try {
      const response = await fetch('/api/reports', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setStats(result.data.overview);
          setError(null);
          cacheTimeRef.current = new Date();
        }
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      setError('Erreur lors du chargement des statistiques');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return { 
    stats, 
    isLoading, 
    error, 
    refresh: () => fetchStats(true) 
  };
}

export default useRealtimeReports;
