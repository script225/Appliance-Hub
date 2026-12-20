'use client';

import { useState, useCallback, useEffect } from 'react';
import { api, TokenManager, AuthResponse, UserProfile } from './api-client-updated';

/**
 * Authentication Hook
 */
export function useAuth() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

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
      try {
        const result = await api.auth.login(email, password);
        if (result.data) {
          TokenManager.setTokens(result.data.access_token, result.data.refresh_token, result.data.user);
          setUser(result.data.user as UserProfile);
          setIsAuthenticated(true);
          return result.data;
        }
      } catch (err) {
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
  const [appliances, setAppliances] = useState<any>(null);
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

      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data || null);
      if (summaryRes.status === 'fulfilled') setSummary(summaryRes.value.data || null);
      if (appliancesRes.status === 'fulfilled') setAppliances(appliancesRes.value.data || null);
      if (warrantyRes.status === 'fulfilled') setWarrantyStatus(warrantyRes.value.data || null);
      if (activityRes.status === 'fulfilled') setRecentActivity(activityRes.value.data || null);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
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
  const [qrCodes, setQrCodes] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchAppliance = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [appRes, docsRes, claimsRes, bookingsRes, qrRes, statsRes] = await Promise.all([
        api.appliances.getById(applianceId),
        api.appliances.getDocuments(applianceId),
        api.appliances.getClaims(applianceId),
        api.appliances.getBookings(applianceId),
        api.appliances.getQrCodes(applianceId),
        api.appliances.getStats(applianceId),
      ]);

      setAppliance(appRes.data);
      setDocuments((docsRes.data as any[]) || []);
      setClaims((claimsRes.data as any[]) || []);
      setBookings((bookingsRes.data as any[]) || []);
      setQrCodes((qrRes.data as any[]) || []);
      setStats(statsRes.data || null);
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
    qrCodes,
    stats,
    loading,
    error,
    refetch: fetchAppliance,
  };
}

/**
 * NEW: Business Users Hook
 */
export function useBusinessUsers(businessId: string) {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.businesses.getUsers(businessId);
      setUsers((result.data as any[]) || []);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  const inviteUser = useCallback(
    async (email: string, role: string) => {
      try {
        const result = await api.businesses.inviteUser(businessId, email, role);
        await fetchUsers();
        return result.data;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        throw error;
      }
    },
    [businessId, fetchUsers]
  );

  const removeUser = useCallback(
    async (userId: string) => {
      try {
        await api.businesses.removeUser(businessId, userId);
        await fetchUsers();
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        throw error;
      }
    },
    [businessId, fetchUsers]
  );

  useEffect(() => {
    if (businessId) {
      fetchUsers();
    }
  }, [businessId, fetchUsers]);

  return {
    users,
    loading,
    error,
    refetch: fetchUsers,
    inviteUser,
    removeUser,
  };
}

/**
 * NEW: Business Settings Hook
 */
export function useBusinessSettings(businessId: string) {
  const [business, setBusiness] = useState<any>(null);
  const [plan, setPlan] = useState<any>(null);
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [webhook, setWebhook] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [businessRes, planRes, apiKeyRes, webhookRes] = await Promise.allSettled([
        api.businesses.getById(businessId),
        api.businesses.getPlan(businessId),
        api.businesses.getApiKey(businessId),
        api.businesses.getWebhook(businessId),
      ]);

      if (businessRes.status === 'fulfilled') setBusiness(businessRes.value.data || null);
      if (planRes.status === 'fulfilled') setPlan(planRes.value.data || null);
      if (apiKeyRes.status === 'fulfilled') setApiKey((apiKeyRes.value.data as any)?.key || null);
      if (webhookRes.status === 'fulfilled') setWebhook(webhookRes.value.data || null);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  const updateBusiness = useCallback(
    async (data: any) => {
      try {
        const result = await api.businesses.update(businessId, data);
        await fetchSettings();
        return result.data;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        throw error;
      }
    },
    [businessId, fetchSettings]
  );

  const regenerateApiKey = useCallback(async () => {
    try {
      const result = await api.businesses.regenerateApiKey(businessId);
      setApiKey((result.data as any)?.key || null);
      return result.data;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
      throw error;
    }
  }, [businessId]);

  const updateWebhook = useCallback(
    async (webhookData: any) => {
      try {
        const result = await api.businesses.updateWebhook(businessId, webhookData);
        setWebhook(result.data || null);
        return result.data;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        throw error;
      }
    },
    [businessId]
  );

  const testWebhook = useCallback(
    async (eventType: string) => {
      try {
        const result = await api.businesses.testWebhook(businessId, eventType);
        return result.data;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        throw error;
      }
    },
    [businessId]
  );

  useEffect(() => {
    if (businessId) {
      fetchSettings();
    }
  }, [businessId, fetchSettings]);

  return {
    business,
    plan,
    apiKey,
    webhook,
    loading,
    error,
    refetch: fetchSettings,
    updateBusiness,
    regenerateApiKey,
    updateWebhook,
    testWebhook,
  };
}

/**
 * NEW: User Notification Settings Hook
 */
export function useNotificationSettings(userId: string) {
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.userSettings.getNotificationSettings(userId);
      setSettings(result.data || null);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const updateSettings = useCallback(
    async (newSettings: any) => {
      try {
        const result = await api.userSettings.updateNotificationSettings(userId, newSettings);
        setSettings(result.data || newSettings);
        return result.data;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        throw error;
      }
    },
    [userId]
  );

  useEffect(() => {
    if (userId) {
      fetchSettings();
    }
  }, [userId, fetchSettings]);

  return {
    settings,
    loading,
    error,
    refetch: fetchSettings,
    updateSettings,
  };
}

/**
 * NEW: Support Hook
 */
export function useSupport() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const submitContact = useCallback(async (data: { name: string; email: string; subject: string; message: string }) => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.support.submitContact(data);
      return result.data;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    submitContact,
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
