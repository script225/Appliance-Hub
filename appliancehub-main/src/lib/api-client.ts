/**
 * API Client for Scana Backend
 * Handles all API calls with JWT authentication
 */

// Without NEXT_PUBLIC_API_URL, assume the API runs on port 3001 of whichever host served
// this page — so a phone that opened http://192.168.x.x:3000 (e.g. via a QR scan) can reach it.
const DEFAULT_API =
  typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:3001`
    : 'http://localhost:3001';
const API_URL = process.env.NEXT_PUBLIC_API_URL || DEFAULT_API;
const API_BASE = process.env.NEXT_PUBLIC_API_URL || DEFAULT_API;

// Types
export interface ApiResponse<T> {
  data?: T;
  total?: number;
  limit?: number;
  offset?: number;
  statusCode?: number;
  message?: string;
  error?: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
    business_id: string;
  };
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: string;
  business_id: string;
  is_active: boolean;
  created_at: string;
}

export interface RequestConfig extends RequestInit {
  params?: Record<string, any>;
  /** Friendly name shown in console logs (e.g. APPLIANCE_GET) */
  apiName?: string;
}

/**
 * Token Management
 */
class TokenManager {
  private static STORAGE_KEY_ACCESS = 'ah_access_token';
  private static STORAGE_KEY_REFRESH = 'ah_refresh_token';
  private static STORAGE_KEY_USER = 'ah_user';

  static getAccessToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(this.STORAGE_KEY_ACCESS);
  }

  static getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(this.STORAGE_KEY_REFRESH);
  }

  static getUser(): any | null {
    if (typeof window === 'undefined') return null;
    const user = localStorage.getItem(this.STORAGE_KEY_USER);
    return user ? JSON.parse(user) : null;
  }

  static setTokens(accessToken: string, refreshToken: string, user?: any): void {
    if (typeof window === 'undefined') return;
    console.log('TokenManager.setTokens - Saving tokens and user:', { user });
    localStorage.setItem(this.STORAGE_KEY_ACCESS, accessToken);
    localStorage.setItem(this.STORAGE_KEY_REFRESH, refreshToken);
    if (user) {
      localStorage.setItem(this.STORAGE_KEY_USER, JSON.stringify(user));
      console.log('Saved user to localStorage:', localStorage.getItem(this.STORAGE_KEY_USER));
    }
  }

  static clearTokens(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(this.STORAGE_KEY_ACCESS);
    localStorage.removeItem(this.STORAGE_KEY_REFRESH);
    localStorage.removeItem(this.STORAGE_KEY_USER);
  }

  static async refreshAccessToken(): Promise<string | null> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return null;

    try {
      const response = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (response.ok) {
        const data = (await response.json()) as ApiResponse<AuthResponse>;
        if (data.data?.access_token) {
          this.setTokens(data.data.access_token, data.data.refresh_token);
          return data.data.access_token;
        }
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
    }

    this.clearTokens();
    return null;
  }
}

/**
 * Parse response body — handles JSON and non-JSON (e.g. empty or text) responses.
 */
async function parseResponseBody(response: Response): Promise<any> {
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

/**
 * Make API request with error handling and authentication
 */
async function apiCall<T>(
  endpoint: string,
  config: RequestConfig = {}
): Promise<ApiResponse<T>> {
  const { params, apiName, ...fetchConfig } = config;
  const logLabel = apiName ?? endpoint;
  const isFormData = fetchConfig.body instanceof FormData;

  try {
    if (typeof window !== 'undefined') {
      console.log(`[API] ${logLabel}`);
    }

    // Build URL with query parameters
    let url = `${API_URL}${endpoint}`;
    if (params) {
      const queryString = new URLSearchParams(
        Object.entries(params).reduce((acc, [key, value]) => {
          if (value !== undefined && value !== null) {
            acc[key] = String(value);
          }
          return acc;
        }, {} as Record<string, string>)
      );
      if (queryString.toString()) {
        url += `?${queryString.toString()}`;
      }
    }

    // Default headers — omit Content-Type for FormData so the browser sets the boundary
    const headers: Record<string, string> = {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(fetchConfig.headers as Record<string, string> | undefined),
    };
    if (isFormData) {
      delete headers['Content-Type'];
    }

    // Add authorization token
    const token = TokenManager.getAccessToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    let response = await fetch(url, {
      ...fetchConfig,
      headers,
    });

    // Handle 401 - try to refresh token
    if (response.status === 401 && !endpoint.includes('/auth/')) {
      const newToken = await TokenManager.refreshAccessToken();
      if (newToken) {
        headers['Authorization'] = `Bearer ${newToken}`;
        response = await fetch(url, {
          ...fetchConfig,
          headers,
        });
      }
    }

    const responseData = await parseResponseBody(response);

    if (!response.ok) {
      console.error(`[API] ${logLabel} - Error:`, {
        status: response.status,
        data: responseData,
      });
      const apiError = new Error(responseData.message || `HTTP ${response.status}`);
      (apiError as any).status = response.status;
      (apiError as any).data = responseData;
      throw apiError;
    }

    if (typeof window !== 'undefined') {
      console.log(`[API] ${logLabel} - Success`);
    }

    // Wrap flat responses in a data property for consistency
    if (responseData.user || responseData.access_token) {
      return { data: responseData } as ApiResponse<T>;
    }

    return responseData as ApiResponse<T>;
  } catch (error) {
    console.error(`[API] ${logLabel} - Failed:`, error instanceof Error ? error.message : error);
    throw error;
  }
}

/**
 * AUTHENTICATION API
 */
export const authApi = {
  register: (data: { email: string; password: string; name: string; business_name: string }) =>
    apiCall<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  login: (email: string, password: string) =>
    apiCall<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getProfile: () =>
    apiCall<UserProfile>('/auth/me'),

  refresh: () =>
    apiCall('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: TokenManager.getRefreshToken() }),
    }),

  logout: () =>
    apiCall('/auth/logout', {
      method: 'POST',
    }),
};

/**
 * BUSINESSES API
 */
export const businessesApi = {
  getAll: (limit = 50, offset = 0) =>
    apiCall('/api/businesses', {
      params: { limit, offset },
    }),

  getById: (businessId: string) =>
    apiCall(`/api/businesses/${businessId}`),

  getUsers: (businessId: string) =>
    apiCall(`/api/businesses/${businessId}/users`),

  getStats: (businessId: string) =>
    apiCall(`/api/businesses/${businessId}/stats`),

  update: (businessId: string, data: any) =>
    apiCall(`/api/businesses/${businessId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  getPlan: (businessId: string) =>
    apiCall(`/api/businesses/${businessId}/plan`),

  getApiKey: (businessId: string) =>
    apiCall(`/api/businesses/${businessId}/api-key`),

  regenerateApiKey: (businessId: string) =>
    apiCall(`/api/businesses/${businessId}/api-key/regenerate`, {
      method: 'POST',
    }),

  getWebhook: (businessId: string) =>
    apiCall(`/api/businesses/${businessId}/webhook`),

  updateWebhook: (businessId: string, data: any) =>
    apiCall(`/api/businesses/${businessId}/webhook`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  testWebhook: (businessId: string, event: string) =>
    apiCall(`/api/businesses/${businessId}/webhook/test`, {
      method: 'POST',
      body: JSON.stringify({ event }),
    }),

  inviteUser: (businessId: string, data: any) =>
    apiCall(`/api/businesses/${businessId}/users/invite`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  removeUser: (businessId: string, userId: string) =>
    apiCall(`/api/businesses/${businessId}/users/${userId}`, {
      method: 'DELETE',
    }),
};

/**
 * APPLIANCES API
 */
export const appliancesApi = {
  getByBusiness: (businessId: string, limit = 50, offset = 0, skipCache = false) =>
    apiCall(`/api/appliances/business/${businessId}`, {
      apiName: 'APPLIANCES_LIST',
      params: {
        limit,
        offset,
        ...(skipCache ? { _t: Date.now() } : {})
      },
    }),

  getById: (applianceId: string) =>
    apiCall(`/api/appliances/${applianceId}`, { apiName: 'APPLIANCE_GET' }),

  getDocuments: (applianceId: string) =>
    apiCall(`/api/appliances/${applianceId}/documents`, { apiName: 'APPLIANCE_DOCUMENTS_LIST' }),

  uploadDocument: (applianceId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiCall(`/api/appliances/${applianceId}/documents`, {
      apiName: 'APPLIANCE_DOCUMENT_UPLOAD',
      method: 'POST',
      body: formData,
    });
  },

  deleteDocument: (applianceId: string, documentId: string) =>
    apiCall(`/api/appliances/${applianceId}/documents/${documentId}`, {
      apiName: 'APPLIANCE_DOCUMENT_DELETE',
      method: 'DELETE',
    }),

  // AI knowledge: scan → OCR → generated guides → cross-verified against OCR
  getKnowledge: (applianceId: string) =>
    apiCall(`/api/appliances/${applianceId}/knowledge`, { apiName: 'APPLIANCE_KNOWLEDGE' }),

  rebuildKnowledge: (applianceId: string, documentId: string) =>
    apiCall(`/api/appliances/${applianceId}/knowledge/${documentId}/rebuild`, {
      apiName: 'APPLIANCE_KNOWLEDGE_REBUILD',
      method: 'POST',
    }),

  getClaims: (applianceId: string) =>
    apiCall(`/api/appliances/${applianceId}/claims`, { apiName: 'APPLIANCE_CLAIMS_LIST' }),

  getBookings: (applianceId: string) =>
    apiCall(`/api/appliances/${applianceId}/bookings`, { apiName: 'APPLIANCE_BOOKINGS_LIST' }),

  getQrCodes: (applianceId: string) =>
    apiCall(`/api/appliances/${applianceId}/qrcodes`, { apiName: 'APPLIANCE_QR_GET' }),

  getStats: (applianceId: string) =>
    apiCall(`/api/appliances/${applianceId}/stats`, { apiName: 'APPLIANCE_STATS' }),

  create: (data: any) =>
    apiCall('/api/appliances', {
      apiName: 'APPLIANCE_CREATE',
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (applianceId: string, data: any) =>
    apiCall(`/api/appliances/${applianceId}`, {
      apiName: 'APPLIANCE_UPDATE',
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (applianceId: string) =>
    apiCall(`/api/appliances/${applianceId}`, {
      apiName: 'APPLIANCE_DELETE',
      method: 'DELETE',
    }),
};

/**
 * DASHBOARD API
 */
export const dashboardApi = {
  getStats: (businessId: string) =>
    apiCall(`/api/dashboard/stats/${businessId}`, { apiName: 'DASHBOARD_STATS' }),

  getAppliances: (businessId: string, limit = 50) =>
    apiCall(`/api/dashboard/appliances/${businessId}`, {
      apiName: 'DASHBOARD_APPLIANCES',
      params: { limit },
    }),

  getSummary: (businessId: string) =>
    apiCall(`/api/dashboard/summary/${businessId}`, { apiName: 'DASHBOARD_SUMMARY' }),

  getWarrantyStatus: (businessId: string) =>
    apiCall(`/api/dashboard/warranty-status/${businessId}`, { apiName: 'DASHBOARD_WARRANTY_STATUS' }),

  getRecentActivity: (businessId: string, limit = 10) =>
    apiCall(`/api/dashboard/recent-activity/${businessId}`, {
      apiName: 'DASHBOARD_RECENT_ACTIVITY',
      params: { limit },
    }),
};

/**
 * CLAIMS API
 */
export const claimsApi = {
  getById: (claimId: string) =>
    apiCall(`/api/claims/${claimId}`),

  getByAppliance: (applianceId: string) =>
    apiCall(`/api/claims/appliance/${applianceId}`, { apiName: 'CLAIMS_BY_APPLIANCE' }),

  create: (data: any) =>
    apiCall('/api/claims', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (claimId: string, data: any) =>
    apiCall(`/api/claims/${claimId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (claimId: string) =>
    apiCall(`/api/claims/${claimId}`, {
      method: 'DELETE',
    }),
};

/**
 * BOOKINGS API
 */
export const bookingsApi = {
  getById: (bookingId: string) =>
    apiCall(`/api/bookings/${bookingId}`),

  getByAppliance: (applianceId: string) =>
    apiCall(`/api/bookings/appliance/${applianceId}`),

  getByStatus: (status: string) =>
    apiCall(`/api/bookings/status/${status}`),

  getUpcoming: (limit = 50) =>
    apiCall('/api/bookings/upcoming/list', {
      params: { limit },
    }),

  create: (data: any) =>
    apiCall('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (bookingId: string, data: any) =>
    apiCall(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (bookingId: string) =>
    apiCall(`/api/bookings/${bookingId}`, {
      method: 'DELETE',
    }),
};

/**
 * CHAT API
 */
export const chatApi = {
  getSession: (sessionId: string) =>
    apiCall(`/api/chat/session/${sessionId}`),

  getMessages: (sessionId: string, limit = 50, offset = 0) =>
    apiCall(`/api/chat/session/${sessionId}/messages`, {
      params: { limit, offset },
    }),

  getSessionsByAppliance: (applianceId: string) =>
    apiCall(`/api/chat/appliance/${applianceId}/sessions`),

  getActiveSessions: (limit = 50) =>
    apiCall('/api/chat/active/sessions', {
      params: { limit },
    }),

  createSession: (data: any) =>
    apiCall('/api/chat/session', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  addMessage: (sessionId: string, data: any) =>
    apiCall(`/api/chat/session/${sessionId}/message`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  endSession: (sessionId: string) =>
    apiCall(`/api/chat/session/${sessionId}/end`, {
      method: 'PUT',
    }),
};

/**
 * ACTIVITIES API
 */
export const activitiesApi = {
  getByBusiness: (businessId: string, limit = 50, offset = 0) =>
    apiCall(`/api/activities/business/${businessId}`, {
      apiName: 'ACTIVITIES_LIST',
      params: { limit, offset },
    }),

  getByAppliance: (applianceId: string, limit = 50) =>
    apiCall(`/api/activities/appliance/${applianceId}`, {
      params: { limit },
    }),

  getByType: (businessId: string, type: string, limit = 50) =>
    apiCall(`/api/activities/business/${businessId}/type/${type}`, {
      params: { limit },
    }),

  getStats: (businessId: string, days = 30) =>
    apiCall(`/api/activities/business/${businessId}/stats`, {
      apiName: 'ACTIVITIES_STATS',
      params: { days },
    }),

  log: (data: any) =>
    apiCall('/api/activities', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

/**
 * USER SETTINGS API
 */
export const userSettingsApi = {
  getNotificationSettings: (userId: string) =>
    apiCall(`/api/users/${userId}/settings/notifications`),

  updateNotificationSettings: (userId: string, data: any) =>
    apiCall(`/api/users/${userId}/settings/notifications`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

/**
 * Combine all APIs and export token manager
 */
/**
 * AI CHATBOT API (public — no auth required)
 */
export const apiClient = {
  // Get chatbot UI config for an appliance
  getChatbotConfig: (applianceId: string) =>
    apiCall(`/api/chat/ai/${applianceId}/config`),

  // Record QR scan + get config
  recordScanAndGetConfig: (applianceId: string) =>
    apiCall(`/api/chat/ai/${applianceId}/scan`, { method: 'POST' }),

  // Verified guides (only items that passed OCR cross-verification)
  getVerifiedGuides: (applianceId: string) =>
    apiCall(`/api/chat/ai/${applianceId}/guides`),

  // Start a new AI chat session
  startAiChatSession: (applianceId: string, customerName?: string, customerEmail?: string) =>
    apiCall(`/api/chat/ai/session`, {
      method: 'POST',
      body: JSON.stringify({ appliance_id: applianceId, customer_name: customerName, customer_email: customerEmail }),
    }),

  // Send a message in an AI chat session
  // Customer's answer to "Did this fix it?"
  recordChatOutcome: (sessionId: string, resolved: boolean) =>
    apiCall(`/api/chat/ai/session/${sessionId}/outcome`, {
      method: 'POST',
      body: JSON.stringify({ resolved }),
    }),

  sendAiChatMessage: (sessionId: string, message: string, customerName?: string, customerEmail?: string) =>
    apiCall(`/api/chat/ai/session/${sessionId}/message`, {
      method: 'POST',
      body: JSON.stringify({ message, customer_name: customerName, customer_email: customerEmail }),
    }),

  // Still pictures from a short clip (never the video itself)
  sendAiChatVideo: (
    sessionId: string,
    video: { images: string[]; note?: string; duration_seconds?: number },
    customerName?: string,
    customerEmail?: string,
  ) =>
    apiCall(`/api/chat/ai/session/${sessionId}/video`, {
      method: 'POST',
      body: JSON.stringify({ ...video, customer_name: customerName, customer_email: customerEmail }),
    }),

  // Get RAG indexing status for an appliance
  getRagStatus: (applianceId: string) =>
    apiCall(`/api/chat/ai/${applianceId}/rag-status`),

  // Get warranty list for an appliance
  getWarranties: (applianceId: string) =>
    apiCall(`/api/appliances/${applianceId}/warranties`, { apiName: 'APPLIANCE_WARRANTIES_LIST' } as any),

  /* ── Repair Agents ── */
  getAgents: (businessId: string) =>
    apiCall(`/api/repair/agents/business/${businessId}`),

  createAgent: (data: any) =>
    apiCall('/api/repair/agents', { method: 'POST', body: JSON.stringify(data) }),

  updateAgent: (agentId: string, data: any) =>
    apiCall(`/api/repair/agents/${agentId}`, { method: 'PATCH', body: JSON.stringify(data) }),

  deleteAgent: (agentId: string) =>
    apiCall(`/api/repair/agents/${agentId}`, { method: 'DELETE' }),

  getAgentReviews: (agentId: string) =>
    apiCall(`/api/repair/agents/${agentId}/reviews`),

  findNearbyAgents: (data: { business_id: string; city: string; zipcode?: string; category?: string }) =>
    apiCall('/api/repair/requests/nearby-agents', { method: 'POST', body: JSON.stringify(data) }),

  /* ── Repair Requests ── */
  getRepairRequests: (businessId: string) =>
    apiCall(`/api/repair/requests/business/${businessId}`),

  getRepairStats: (businessId: string) =>
    apiCall(`/api/repair/requests/business/${businessId}/stats`),

  getRepairRequestsByAppliance: (applianceId: string) =>
    apiCall(`/api/repair/requests/appliance/${applianceId}`),

  createRepairRequest: (data: any) =>
    apiCall('/api/repair/requests', { method: 'POST', body: JSON.stringify(data) }),

  assignRepairAgent: (requestId: string, data: { agent_id: string; scheduled_date?: string }) =>
    apiCall(`/api/repair/requests/${requestId}/assign`, { method: 'POST', body: JSON.stringify(data) }),

  updateRepairStatus: (requestId: string, data: { status: string; repair_cost?: number; agent_notes?: string }) =>
    apiCall(`/api/repair/requests/${requestId}/status`, { method: 'PATCH', body: JSON.stringify(data) }),

  /* ── Repair Reviews ── */
  submitRepairReview: (data: { repair_request_id: string; rating: number; comment?: string; reviewer_name?: string }) =>
    apiCall('/api/repair/reviews', { method: 'POST', body: JSON.stringify(data) }),

  /* ── Spare Parts ── */
  getSparePartsByBusiness: (businessId: string) =>
    apiCall(`/api/parts/business/${businessId}`),

  getSparePartsByAppliance: (applianceId: string) =>
    apiCall(`/api/parts/appliance/${applianceId}`),

  suggestSpareParts: (applianceId: string, issue: string) =>
    apiCall(`/api/parts/appliance/${applianceId}/suggest?issue=${encodeURIComponent(issue)}`),

  createSparePart: (data: any) =>
    apiCall('/api/parts', { method: 'POST', body: JSON.stringify(data) }),

  updateSparePart: (partId: string, data: any) =>
    apiCall(`/api/parts/${partId}`, { method: 'PATCH', body: JSON.stringify(data) }),

  deleteSparePart: (partId: string) =>
    apiCall(`/api/parts/${partId}`, { method: 'DELETE' }),

  /* ── Parts Orders ── */
  getPartsOrdersByBusiness: (businessId: string) =>
    apiCall(`/api/parts/orders/business/${businessId}`),

  getPartsOrdersByAppliance: (applianceId: string) =>
    apiCall(`/api/parts/orders/appliance/${applianceId}`),

  createPartsOrder: (data: any) =>
    apiCall('/api/parts/orders', { method: 'POST', body: JSON.stringify(data) }),

  updatePartsOrderStatus: (orderId: string, data: { status: string; tracking_number?: string }) =>
    apiCall(`/api/parts/orders/${orderId}/status`, { method: 'PATCH', body: JSON.stringify(data) }),
};

/**
 * SUPPORT CASES, OUTCOMES, DOCUMENTATION GAPS & MAINTENANCE
 */
export const casesApi = {
  list: (businessId: string, params: { outcome?: string; appliance_id?: string } = {}) =>
    apiCall(`/api/support-cases/business/${businessId}`, { apiName: 'CASES_LIST', params }),

  metrics: (businessId: string, days = 30) =>
    apiCall(`/api/support-cases/business/${businessId}/metrics`, { apiName: 'CASES_METRICS', params: { days } }),

  update: (caseId: string, data: { outcome?: string; resolution_note?: string }) =>
    apiCall(`/api/support-cases/${caseId}`, { method: 'PATCH', body: JSON.stringify(data) }),

  gaps: (businessId: string, applianceId?: string) =>
    apiCall(`/api/knowledge-gaps/business/${businessId}`, { apiName: 'KNOWLEDGE_GAPS', params: { appliance_id: applianceId } }),

  dismissGap: (gapId: string) =>
    apiCall(`/api/knowledge-gaps/${gapId}/dismiss`, { method: 'POST' }),

  maintenance: (applianceId: string) =>
    apiCall(`/api/appliances/${applianceId}/maintenance`, { apiName: 'MAINTENANCE' }),

  addMaintenance: (applianceId: string, data: { title: string; frequency: string; details?: string }) =>
    apiCall(`/api/appliances/${applianceId}/maintenance`, { method: 'POST', body: JSON.stringify(data) }),

  deleteMaintenance: (taskId: string) =>
    apiCall(`/api/maintenance-tasks/${taskId}`, { method: 'DELETE' }),
};

/**
 * RECALLS, COMPATIBILITY & INSIGHTS (roadmap modules E, G, I, J, K, Q)
 */
export const insightsApi = {
  recalls: (businessId: string) =>
    apiCall(`/api/recalls/business/${businessId}`, { apiName: 'RECALLS' }),
  createRecall: (data: Record<string, unknown>) =>
    apiCall('/api/recalls', { method: 'POST', body: JSON.stringify(data) }),
  updateRecall: (id: string, data: Record<string, unknown>) =>
    apiCall(`/api/recalls/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteRecall: (id: string) =>
    apiCall(`/api/recalls/${id}`, { method: 'DELETE' }),
  applianceRecalls: (applianceId: string, serial?: string) =>
    apiCall(`/api/appliances/${applianceId}/recalls`, { params: { serial } }),

  compatibility: (businessId: string, model: string, q?: string) =>
    apiCall(`/api/parts/compatibility/${businessId}`, { params: { model, q } }),

  faults: (businessId: string, days = 90) =>
    apiCall(`/api/insights/faults/${businessId}`, { params: { days } }),
  productRecord: (businessId: string, query: { serial?: string; email?: string }) =>
    apiCall(`/api/insights/product-record/${businessId}`, { params: query }),
  technicianBrief: (repairRequestId: string) =>
    apiCall(`/api/insights/technician-brief/${repairRequestId}`),
  docTest: (applianceId: string) =>
    apiCall(`/api/insights/doc-test/${applianceId}`, { method: 'POST' }),
};

/**
 * SCANA CONNECT (integration layer) — scoped to the signed-in user's business
 */
export const connectApi = {
  overview: () => apiCall('/v1/connect/overview'),
  connections: () => apiCall('/v1/connect/connections'),
  createConnection: (data: { name?: string; url: string; mode?: string; require_approval?: boolean }) =>
    apiCall('/v1/connect/connections', { method: 'POST', body: JSON.stringify(data) }),
  updateConnection: (id: string, data: Record<string, unknown>) =>
    apiCall(`/v1/connect/connections/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  testConnection: (id: string) => apiCall(`/v1/connect/connections/${id}/test`, { method: 'POST' }),
  rotateSecret: (id: string) => apiCall(`/v1/connect/connections/${id}/rotate-secret`, { method: 'POST' }),
  deleteConnection: (id: string) => apiCall(`/v1/connect/connections/${id}`, { method: 'DELETE' }),

  deliveries: (status?: string) => apiCall('/v1/connect/deliveries', { params: { status } }),
  approveDelivery: (id: string) => apiCall(`/v1/connect/deliveries/${id}/approve`, { method: 'POST' }),
  rejectDelivery: (id: string) => apiCall(`/v1/connect/deliveries/${id}/reject`, { method: 'POST' }),
  retryDelivery: (id: string) => apiCall(`/v1/connect/deliveries/${id}/retry`, { method: 'POST' }),

  previewImport: (csv: string, mapping?: Record<string, string>) =>
    apiCall('/v1/connect/products/imports/preview', { method: 'POST', body: JSON.stringify({ csv, mapping }) }),
  runImport: (data: { csv: string; mapping: Record<string, string>; file_name?: string; resolve?: Record<string, string>; skip_lines?: number[] }) =>
    apiCall('/v1/connect/products/imports', { method: 'POST', body: JSON.stringify(data) }),

  syncRuns: () => apiCall('/v1/connect/sync-runs'),
  auditEvents: () => apiCall('/v1/connect/audit-events'),
};

/**
 * CAMPAIGNS & NOTIFICATIONS
 */
export const engagementApi = {
  // Public (chat page, preference links)
  placement: (applianceId: string, moment: string, sessionId?: string | null) =>
    apiCall('/api/engagement/placement', { params: { appliance_id: applianceId, moment, session_id: sessionId ?? undefined } }),
  pushKey: () => apiCall('/api/engagement/push-key'),
  subscribe: (data: Record<string, unknown>) =>
    apiCall('/api/engagement/subscribe', { method: 'POST', body: JSON.stringify(data) }),
  preferences: (token: string) => apiCall(`/api/engagement/preferences/${token}`),
  updatePreferences: (token: string, data: Record<string, unknown>) =>
    apiCall(`/api/engagement/preferences/${token}`, { method: 'POST', body: JSON.stringify(data) }),

  // Dashboard
  campaigns: () => apiCall('/v1/engagement/campaigns'),
  createCampaign: (data: Record<string, unknown>) =>
    apiCall('/v1/engagement/campaigns', { method: 'POST', body: JSON.stringify(data) }),
  updateCampaign: (id: string, data: Record<string, unknown>) =>
    apiCall(`/v1/engagement/campaigns/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteCampaign: (id: string) => apiCall(`/v1/engagement/campaigns/${id}`, { method: 'DELETE' }),
  campaignStats: (id: string, days = 30) => apiCall(`/v1/engagement/campaigns/${id}/stats`, { params: { days } }),
  audience: (id: string) => apiCall(`/v1/engagement/campaigns/${id}/audience`),
  sendCampaign: (id: string) => apiCall(`/v1/engagement/campaigns/${id}/send`, { method: 'POST' }),
  subscribers: () => apiCall('/v1/engagement/subscribers'),
  notifications: () => apiCall('/v1/engagement/notifications'),
  channels: () => apiCall('/v1/engagement/channels'),
  test: (data: Record<string, unknown>) =>
    apiCall('/v1/engagement/test', { method: 'POST', body: JSON.stringify(data) }),
};

/** Absolute URL for an API path (e.g. for <img src> or links). */
export function apiUrl(path: string): string {
  return `${API_URL}${path}`;
}

/** Fetch a file from an authenticated endpoint and return an object URL (for downloads/previews). */
export async function fetchAuthedBlob(path: string): Promise<{ url: string; filename: string | null }> {
  const token = TokenManager.getAccessToken();
  const res = await fetch(apiUrl(path), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const cd = res.headers.get('content-disposition') ?? '';
  const m = cd.match(/filename="([^"]+)"/);
  return { url: URL.createObjectURL(await res.blob()), filename: m?.[1] ?? null };
}

/**
 * REPAIR JOURNEY — product identity, case tracking, evidence, operations
 */
export const journeyApi = {
  resolve: (q: string, method: 'typed' | 'barcode' | 'qr' = 'typed', brand?: string | null) =>
    apiCall('/v1/products/resolve', { params: { q, method, brand: brand ?? undefined } }),
  resolvePhoto: (photo: File, brand?: string | null) => {
    const fd = new FormData();
    fd.append('photo', photo);
    return apiCall(`/v1/products/resolve/photo${brand ? `?brand=${encodeURIComponent(brand)}` : ''}`, { method: 'POST', body: fd });
  },
  confirm: (resolutionId: string, applianceId: string, edited = false) =>
    apiCall(`/v1/products/resolve/${resolutionId}/confirm`, { method: 'POST', body: JSON.stringify({ appliance_id: applianceId, edited }) }),

  case: (token: string) => apiCall(`/v1/cases/${token}`),
  updateCase: (token: string, data: Record<string, unknown>) =>
    apiCall(`/v1/cases/${token}`, { method: 'PATCH', body: JSON.stringify(data) }),
  addEvidence: (token: string, files: File[]) => {
    const fd = new FormData();
    files.forEach((f) => fd.append('files', f));
    return apiCall(`/v1/cases/${token}/evidence`, { method: 'POST', body: fd });
  },
  evidenceUrl: (token: string, evidenceId: string) => apiUrl(`/v1/cases/${token}/evidence/${evidenceId}`),
  confirmOutcome: (token: string, fixed: boolean, note?: string) =>
    apiCall(`/v1/cases/${token}/outcome`, { method: 'POST', body: JSON.stringify({ fixed, note }) }),

  teamCase: (id: string) => apiCall(`/v1/journey/cases/${id}`),
  serviceOps: (days = 90) => apiCall('/v1/journey/service-ops', { params: { days } }),
};

export const api = {
  journey: journeyApi,
  engagement: engagementApi,
  connect: connectApi,
  insights: insightsApi,
  cases: casesApi,
  auth: authApi,
  businesses: businessesApi,
  appliances: appliancesApi,
  dashboard: dashboardApi,
  claims: claimsApi,
  bookings: bookingsApi,
  chat: chatApi,
  activities: activitiesApi,
  userSettings: userSettingsApi,
};

export { TokenManager };
export default api;
