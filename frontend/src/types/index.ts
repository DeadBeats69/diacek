export type ScreeningType = 'quick' | 'full';
export type UserRole = 'admin' | 'staff';

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface PredictResponse {
  prediction: 0 | 1;
  label: 'class_0' | 'class_1';
  screening_type: ScreeningType;
  model: {
    key: string;
    version: string;
  };
  created_at: string;
  decision_path: string[];
  disclaimer: string;
}

export interface Patient {
  id: number;
  patient_code: string;
  display_name: string;
  birth_date: string | null;
  contact: string | null;
  consent_recorded_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export interface StoredScreening {
  id: string;
  patient_id: number | null;
  patient_code: string | null;
  patient_name: string | null;
  created_by: string | null;
  screening_type: ScreeningType;
  prediction: 0 | 1;
  result_label: string;
  model_key: string;
  model_version: string;
  created_at: string;
  notes: string | null;
  answers?: Record<string, number> | null;
  disclaimer: string;
}

export interface DashboardSummary {
  total_screenings: number;
  total_patients: number;
  class_0_count: number;
  class_1_count: number;
  quick_count: number;
  full_count: number;
  trend: Array<{
    date: string;
    total: number;
    class_0: number;
    class_1: number;
  }>;
  recent_screenings: StoredScreening[];
  analytics_note: string;
}

export interface ModelMetrics {
  accuracy: number;
  precision_class_0: number;
  recall_class_0: number;
  f1_class_0: number;
  precision_class_1: number;
  recall_class_1: number;
  f1_class_1: number;
  macro_precision: number;
  macro_recall: number;
  macro_f1: number;
  weighted_f1: number;
  roc_auc: number;
  confusion_matrix: number[][];
}

export interface ModelMetadata {
  model_version: string;
  trained_at: string;
  target: string;
  algorithm: string;
  parameters: Record<string, unknown>;
  full_features: string[];
  quick_features: string[];
  dataset: {
    filename: string;
    rows_raw: number;
    rows_clean: number;
    cleaning_strategy: string;
  };
  train_rows: number;
  test_rows: number;
  environment: Record<string, string>;
  metrics_full: ModelMetrics;
  metrics_quick: ModelMetrics;
  feature_importance_full: Record<string, number>;
  feature_importance_quick: Record<string, number>;
  limitations: string[];
}
