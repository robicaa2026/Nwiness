export interface OrgUnit {
  id: string;
  name: string;
  parent_id: string | null;
  is_active: boolean;
  manager?: string | null;
  legal_advisor?: string | null;
  finance_manager?: string | null;
  cto?: string | null;
  deputy_ceo?: string | null;
  children?: OrgUnit[];
}

export interface SystemUser {
  id: string;
  username: string;
  user_code: string;
  email: string;
  password: string;
  org_unit_id: string | null;
  last_login: string | null;
  permission_users: 'none' | 'view' | 'edit';
  permission_values: 'none' | 'view' | 'edit';
  permission_workplan: 'none' | 'view' | 'edit';
  is_active: boolean;
}

export interface LookupValue {
  id: string;
  category: string;
  value: string;
  label: string;
  sort_order: number;
  is_active: boolean;
  metadata: Record<string, any>;
}

export interface Tender {
  id: string;
  customer_name: string | null;
  customer_sector: string | null;
  tender_name: string | null;
  estimated_scope: number | null;
  level: number | null;
  deal_type: string | null;
  duration_months: number | null;
  win_type: string | null;
  tender_type: string | null;
  preparation_cost: number | null;
  win_probability: number | null;
  status: string;
  division: string | null;
  business_line: string | null;
  division_manager: string | null;
  opportunity_manager: string | null;
  proposal_manager: string | null;
  solution_architect: string | null;
  additional_team: string | null;
  other_units: string | null;
  tender_coordinator: string | null;
  cloud_services: string | null;
  cloud_type: string | null;
  cloud_service_type: string | null;
  received_date: string | null;
  clarification_date: string | null;
  submission_date: string | null;
  preparation_close_date: string | null;
  managed_by_bc: string | null;
  legal_advisor: string | null;
  finance_person: string | null;
  line_manager: string | null;
  cfo: string | null;
  deputy_ceo: string | null;
  cto: string | null;
  economist: string | null;
  cost_score: number | null;
  quality_score: number | null;
  gonogo: string | null;
  drb1_summary: string | null;
  drb2_summary: string | null;
  drb3_summary: string | null;
  closing_notes: string | null;
  ai_summary: string | null;
  status_new_date: string | null;
  status_drb1_date: string | null;
  status_drb2_date: string | null;
  status_drb3_date: string | null;
  status_done_date: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TenderAttachment {
  id: string;
  tender_id: string;
  file_name: string;
  file_path: string;
  file_type: string | null;
  file_size: number | null;
}

export interface WorkPlanTask {
  id: string;
  tender_id: string;
  title: string;
  description: string | null;
  status: string;
  due_date: string | null;
  assigned_to: string | null;
  sort_order: number;
}
