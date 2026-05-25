const BASE_URL = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(error.detail || 'Request failed');
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export interface Deal {
  id: number;
  company: string;
  location: string | null;
  region: string | null;
  sector: string | null;
  sector_detail: string | null;
  company_size: string | null;
  website: string | null;
  contact_name: string | null;
  contact_function: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  other_contacts: string | null;
  ai_opportunity: string | null;
  vacancy_signal: string | null;
  pitch_line: string | null;
  status: string;
  priority: number;
  expected_revenue: number | null;
  probability: number | null;
  source: string | null;
  follow_up_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DealListResponse {
  deals: Deal[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}

export interface Activity {
  id: number;
  deal_id: number;
  type: string;
  subject: string | null;
  content: string | null;
  date: string;
  created_at: string;
}

export interface DashboardData {
  pipeline_counts: Record<string, number>;
  pipeline_value: number;
  won_this_month: number;
  lost_this_month: number;
  deals_by_region: Record<string, number>;
}

export interface FollowUp {
  id: number;
  company: string;
  contact_name: string | null;
  follow_up_date: string;
  status: string;
  is_overdue: boolean;
}

export interface ImportPreview {
  columns: string[];
  preview_rows: Record<string, string | null>[];
  total_rows: number;
}

export interface ImportResult {
  imported: number;
  skipped: number;
  errors: string[];
}

export const api = {
  deals: {
    list(params?: Record<string, string>) {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<DealListResponse>(`/deals${qs}`);
    },
    get(id: number) {
      return request<Deal>(`/deals/${id}`);
    },
    create(deal: Partial<Deal>) {
      return request<Deal>('/deals', { method: 'POST', body: JSON.stringify(deal) });
    },
    update(id: number, deal: Partial<Deal>) {
      return request<Deal>(`/deals/${id}`, { method: 'PUT', body: JSON.stringify(deal) });
    },
    delete(id: number) {
      return request<void>(`/deals/${id}`, { method: 'DELETE' });
    },
  },

  activities: {
    list(dealId: number) {
      return request<Activity[]>(`/deals/${dealId}/activities`);
    },
    create(dealId: number, activity: { type: string; subject?: string; content?: string; date?: string }) {
      return request<Activity>(`/deals/${dealId}/activities`, { method: 'POST', body: JSON.stringify(activity) });
    },
    delete(activityId: number) {
      return request<void>(`/activities/${activityId}`, { method: 'DELETE' });
    },
  },

  dashboard: {
    get() {
      return request<DashboardData>('/dashboard');
    },
    followUps() {
      return request<FollowUp[]>('/dashboard/follow-ups');
    },
  },

  import: {
    async preview(file: File) {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${BASE_URL}/import/preview`, { method: 'POST', body: formData });
      if (!res.ok) throw new Error('Preview failed');
      return res.json() as Promise<ImportPreview>;
    },
    async execute(file: File, columnMapping: Record<string, string>) {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('column_mapping', JSON.stringify(columnMapping));
      const res = await fetch(`${BASE_URL}/import/execute`, { method: 'POST', body: formData });
      if (!res.ok) throw new Error('Import failed');
      return res.json() as Promise<ImportResult>;
    },
  },
};
