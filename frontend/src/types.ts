export interface AuthConfig {
  google_client_id_configured: boolean;
  google_client_id: string;
}

export interface User {
  id: number;
  email: string;
  name: string;
  avatar_url?: string | null;
  role: "Admin" | "Pharmacist" | "Partner Clinic" | string;
  branch_id?: number | null;
  created_at: string;
}

export interface Branch {
  id: number;
  name: string;
  code: string;
  city: string;
  region: string;
  latitude: number;
  longitude: number;
  branch_type: string;
  lead_time_days: number;
}

export interface Medicine {
  id: number;
  sku: string;
  name: string;
  generic_name: string;
  category: string;
  storage_condition: string;
  is_otc: boolean;
  safety_stock_days: number;
  unit_label: string;
}

export interface BatchEnriched {
  id: number;
  medicine_id: number;
  medicine_name: string;
  generic_name: string;
  sku: string;
  category: string;
  storage_condition: string;
  is_otc: boolean;
  branch_id: number;
  branch_name: string;
  branch_code: string;
  batch_number: string;
  initial_quantity: number;
  current_quantity: number;
  unit_cost: number;
  total_value: number;
  manufacture_date: string;
  expiry_date: string;
  status: string;
  days_to_expiry: number;
  predicted_daily_demand: number;
  projected_waste_units: number;
  projected_waste_value: number;
  risk_score: number;
  risk_tier: "Safe" | "Watch" | "High Risk" | "Expired" | "Depleted" | string;
  recommended_action: string;
  suggested_markdown_pct: number;
}

export interface PublicImpactResponse {
  metrics: {
    active_batches: number;
    units_tracked: number;
    at_risk_batches: number;
    waste_prevented_value: number;
    partner_clinics: number;
    medicine_skus: number;
    forecast_accuracy_pct: number;
    active_transfer_routes: number;
  };
  branches: Array<{
    id: number;
    name: string;
    code: string;
    city: string;
    region: string;
    branch_type: string;
    latitude: number;
    longitude: number;
    active_batches: number;
    total_units: number;
    high_risk_batches: number;
  }>;
  top_routes: Array<{
    medicine_name: string;
    source_branch_name: string;
    target_branch_name: string;
    quantity: number;
    estimated_savings: number;
    distance_km: number;
  }>;
}

export interface DashboardAnalytics {
  kpis: {
    total_inventory_value: number;
    active_batches: number;
    total_units: number;
    high_risk_batches: number;
    watch_batches: number;
    expired_batches: number;
    projected_waste_value: number;
    realized_savings: number;
    potential_lp_savings: number;
    forecast_accuracy_pct: number;
    reorder_alerts_count: number;
  };
  expiry_horizon: Array<{
    window: string;
    units: number;
    value: number;
    batches: number;
  }>;
  waste_by_category: Array<{
    category: string;
    active_value: number;
    projected_waste_value: number;
    high_risk_count: number;
  }>;
  demand_curve: Array<{
    date: string;
    actual: number | null;
    predicted: number;
  }>;
  savings_timeline: Array<{
    date: string;
    cumulative_savings: number;
    type: string;
  }>;
  reorder_alerts: Array<{
    medicine_id: number;
    medicine_name: string;
    sku: string;
    branch_id: number;
    branch_name: string;
    current_stock: number;
    predicted_daily_demand: number;
    days_of_cover: number;
    reorder_point_days: number;
    recommended_order_qty: number;
  }>;
  recent_audits: Array<{
    id: number;
    actor_email: string;
    action: string;
    entity_type: string;
    details: string;
    created_at: string;
  }>;
}

export interface TransferRecommendation {
  id?: number | null;
  medicine_id: number;
  medicine_name: string;
  sku: string;
  source_batch_id: number;
  batch_number: string;
  expiry_date: string;
  source_branch_id: number;
  source_branch_name: string;
  target_branch_id: number;
  target_branch_name: string;
  quantity: number;
  estimated_savings: number;
  distance_km: number;
  ai_rationale: string;
  status: string;
  created_at?: string | null;
  executed_at?: string | null;
}

export interface DispenseResult {
  medicine_id: number;
  branch_id: number;
  total_dispensed: number;
  allocations: Array<{
    batch_id: number;
    batch_number: string;
    expiry_date: string;
    quantity_taken: number;
    remaining_in_batch: number;
  }>;
}

export interface ForecastResponse {
  predicted_daily_demand: number;
  accuracy_pct: number;
  trend_direction: string;
  forecast_series: Array<{ date: string; predicted_demand: number }>;
  history_series: Array<{ date: string; actual_demand: number }>;
}

export interface CopilotResponse {
  answer: string;
  engine: string;
  supporting_records: Array<Record<string, unknown>>;
}
