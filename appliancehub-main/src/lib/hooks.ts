'use client';

import { useState, useCallback, useEffect } from 'react';
import { api, TokenManager, AuthResponse, UserProfile } from './api-client';

/**
 * Generic API Hook
 */
export function useAPI<T>(
  apiCall: () => Promise<any>,
  dependencies: any[] = []
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const execute = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiCall();
      setData(result.data);
      return result.data;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, dependencies);

  return { data, loading, error, execute };
}

/**
 * Authentication Hook
 */
export function useAuth() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check if user is already logged in on mount
  useEffect(() => {
    const checkAuth = async () => {
      const token = TokenManager.getAccessToken();
      const storedUser = TokenManager.getUser();
      
      if (token && storedUser) {
        setUser(storedUser as UserProfile);
        setIsAuthenticated(true);
      } else if (token) {
        try {
          const result = await api.auth.getProfile();
          if (result.data) {
            setUser(result.data);
            setIsAuthenticated(true);
            TokenManager.setTokens(token, TokenManager.getRefreshToken() || '', result.data);
          }
        } catch (err) {
          TokenManager.clearTokens();
          setIsAuthenticated(false);
        }
      }
    };

    checkAuth();
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      setLoading(true);
      setError(null);

      // Demo credentials — works without a backend
      const DEMO_EMAIL = 'demo@appliancehub.com';
      const DEMO_PASSWORD = 'demo123';
      const DEMO_PASSWORD_ALT = 'password123';

      try {
        const result = await api.auth.login(email, password);
        console.log('Login hook - result:', result);
        if (result.data) {
          console.log('Login hook - Saving tokens with user:', result.data.user);
          TokenManager.setTokens(result.data.access_token, result.data.refresh_token, result.data.user);
          setUser(result.data.user as UserProfile);
          setIsAuthenticated(true);
          return result.data;
        }
      } catch (err) {
        // If demo credentials are used and the backend rejects them, fall back to the local demo experience.
        const isDemoCredentials =
          email === DEMO_EMAIL && (password === DEMO_PASSWORD || password === DEMO_PASSWORD_ALT);
        const statusCode = err instanceof Error ? (err as any).status : undefined;
        const isAuthError = statusCode === 401 ||
          (err instanceof Error && err.message.toLowerCase().includes('invalid email or password'));

        if (isAuthError && isDemoCredentials) {
          const mockUser = {
            id: 'demo-user-001',
            email: DEMO_EMAIL,
            name: 'Demo User',
            role: 'owner',
            business_id: 'demo-business-001',
            is_active: true,
            created_at: new Date().toISOString(),
          };
          const mockData = {
            access_token: 'demo_access_token',
            refresh_token: 'demo_refresh_token',
            user: mockUser,
          };
          TokenManager.setTokens(mockData.access_token, mockData.refresh_token, mockUser);
          setUser(mockUser as UserProfile);
          setIsAuthenticated(true);
          setLoading(false);
          return mockData;
        }

        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const register = useCallback(
    async (email: string, password: string, name: string, business_name: string) => {
      setLoading(true);
      setError(null);
      try {
        const result = await api.auth.register({ email, password, name, business_name });
        if (result.data) {
          TokenManager.setTokens(result.data.access_token, result.data.refresh_token, result.data.user);
          setUser(result.data.user as UserProfile);
          setIsAuthenticated(true);
          return result.data;
        }
      } catch (err) {
        // If the network is unreachable, allow mock registration
        const isNetworkError = err instanceof TypeError && (err.message.includes('fetch') || err.message.includes('network'));

        if (isNetworkError) {
          const mockUser = {
            id: `user-${Date.now()}`,
            email,
            name,
            role: 'owner',
            business_id: `business-${Date.now()}`,
            is_active: true,
            created_at: new Date().toISOString(),
          };
          const mockData = {
            access_token: 'mock_access_token',
            refresh_token: 'mock_refresh_token',
            user: mockUser,
          };
          TokenManager.setTokens(mockData.access_token, mockData.refresh_token, mockUser);
          setUser(mockUser as UserProfile);
          setIsAuthenticated(true);
          setLoading(false);
          return mockData;
        }

        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      TokenManager.clearTokens();
      setUser(null);
      setIsAuthenticated(false);
    }
  }, []);

  return {
    user,
    isAuthenticated,
    loading,
    error,
    login,
    register,
    logout,
  };
}

/**
 * Dashboard Hook
 */
export function useDashboard(businessId: string) {
  const [stats, setStats] = useState<any>(null);
  const [summary, setSummary] = useState<any>(null);
  const [appliances, setAppliances] = useState<any[]>([]);
  const [warrantyStatus, setWarrantyStatus] = useState<any>(null);
  const [recentActivity, setRecentActivity] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, summaryRes, appliancesRes, warrantyRes, activityRes] = await Promise.allSettled([
        api.dashboard.getStats(businessId),
        api.dashboard.getSummary(businessId),
        api.dashboard.getAppliances(businessId),
        api.dashboard.getWarrantyStatus(businessId),
        api.dashboard.getRecentActivity(businessId),
      ]);

      // Handle settled promises - don't fail if some endpoints are 404.
      // Most dashboard endpoints return a flat object (no `data` wrapper), so fall back to the body itself.
      const unwrap = (res: any) => res?.data ?? res ?? null;
      if (statsRes.status === 'fulfilled') setStats(unwrap(statsRes.value));
      if (summaryRes.status === 'fulfilled') setSummary(unwrap(summaryRes.value));
      if (appliancesRes.status === 'fulfilled') {
        const list = unwrap(appliancesRes.value);
        setAppliances(Array.isArray(list) ? list : []);
      }
      if (warrantyRes.status === 'fulfilled') setWarrantyStatus(unwrap(warrantyRes.value));
      if (activityRes.status === 'fulfilled') setRecentActivity(unwrap(activityRes.value));
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
      console.error('Dashboard fetch error:', error);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    if (businessId) {
      fetchDashboard();
    }
  }, [businessId, fetchDashboard]);

  return {
    stats,
    summary,
    appliances,
    warrantyStatus,
    recentActivity,
    loading,
    error,
    refetch: fetchDashboard,
  };
}

/**
 * Appliances Hook
 */
export function useAppliances(businessId: string, limit = 50) {
  const [appliances, setAppliances] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchAppliances = useCallback(async (offset = 0) => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.appliances.getByBusiness(businessId, limit, offset);
      setAppliances((result.data as any[]) || []);
      setTotal(result.total || 0);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
    } finally {
      setLoading(false);
    }
  }, [businessId, limit]);

  useEffect(() => {
    if (businessId) {
      fetchAppliances();
    }
  }, [businessId, fetchAppliances]);

  return {
    appliances,
    total,
    loading,
    error,
    refetch: fetchAppliances,
  };
}

/**
 * Single Appliance Hook
 */
export function useAppliance(applianceId: string) {
  const [appliance, setAppliance] = useState<any>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [claims, setClaims] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchAppliance = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [appRes, docsRes, claimsRes, bookingsRes] = await Promise.all([
        api.appliances.getById(applianceId),
        api.appliances.getDocuments(applianceId),
        api.appliances.getClaims(applianceId),
        api.appliances.getBookings(applianceId),
      ]);

      setAppliance(appRes.data);
      setDocuments((docsRes.data as any[]) || []);
      setClaims((claimsRes.data as any[]) || []);
      setBookings((bookingsRes.data as any[]) || []);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
    } finally {
      setLoading(false);
    }
  }, [applianceId]);

  useEffect(() => {
    if (applianceId) {
      fetchAppliance();
    }
  }, [applianceId, fetchAppliance]);

  return {
    appliance,
    documents,
    claims,
    bookings,
    loading,
    error,
    refetch: fetchAppliance,
  };
}

/**
 * Claims Hook
 */
export function useClaims(applianceId: string) {
  const [claims, setClaims] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchClaims = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.appliances.getClaims(applianceId);
      setClaims((result.data as any[]) || []);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
    } finally {
      setLoading(false);
    }
  }, [applianceId]);

  const createClaim = useCallback(
    async (data: any) => {
      try {
        const result = await api.claims.create(data);
        await fetchClaims();
        return result.data;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        throw error;
      }
    },
    [fetchClaims]
  );

  useEffect(() => {
    if (applianceId) {
      fetchClaims();
    }
  }, [applianceId, fetchClaims]);

  return {
    claims,
    loading,
    error,
    refetch: fetchClaims,
    createClaim,
  };
}

/**
 * Bookings Hook
 */
export function useBookings(applianceId?: string) {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let result;
      if (applianceId) {
        result = await api.appliances.getBookings(applianceId);
      } else {
        result = await api.bookings.getUpcoming();
      }
      setBookings((result.data as any[]) || []);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
    } finally {
      setLoading(false);
    }
  }, [applianceId]);

  const createBooking = useCallback(
    async (data: any) => {
      try {
        const result = await api.bookings.create(data);
        await fetchBookings();
        return result.data;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        throw error;
      }
    },
    [fetchBookings]
  );

  useEffect(() => {
    fetchBookings();
  }, [applianceId, fetchBookings]);

  return {
    bookings,
    loading,
    error,
    refetch: fetchBookings,
    createBooking,
  };
}

/**
 * Activities Hook
 */
export function useActivities(businessId: string) {
  const [activities, setActivities] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchActivities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [activitiesRes, statsRes] = await Promise.all([
        api.activities.getByBusiness(businessId),
        api.activities.getStats(businessId),
      ]);

      setActivities((activitiesRes.data as any[]) || []);
      setStats(statsRes.data);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    if (businessId) {
      fetchActivities();
    }
  }, [businessId, fetchActivities]);

  return {
    activities,
    stats,
    loading,
    error,
    refetch: fetchActivities,
  };
}
