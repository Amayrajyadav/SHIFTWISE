export type Priority = 'urgent' | 'high' | 'medium' | 'low';
export type Category = 'kitchen' | 'inventory' | 'maintenance' | 'front_of_house' | 'staff' | 'general';
export type EntryStatus = 'open' | 'in_progress' | 'resolved';
export type SupportedLanguage = 'en-IN' | 'hi-IN' | 'te-IN';

export interface OperationalEntry {
  id: number;
  title: string;
  transcript: string;
  category: Category;
  priority: Priority;
  status: EntryStatus;
  shift_type: string;
  logged_by: string;
  location?: string | null;
  affected_item?: string | null;
  quantity?: string | null;
  reason?: string | null;
  responsible_person?: string | null;
  resolution_notes?: string | null;
  resolved_by?: string | null;
  resolved_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface VoiceAnalyzeResponse {
  parsed_title: string;
  category: Category;
  priority: Priority;
  location?: string | null;
  affected_item?: string | null;
  quantity?: string | null;
  reason?: string | null;
  responsible_person?: string | null;
  status: string;
  shift_type: string;
  logged_by: string;
  original_transcript: string;
  detected_keywords: string[];
  clarification_needed: boolean;
  clarification_prompt?: string | null;
}

export interface VoiceConfirmRequest {
  title: string;
  transcript: string;
  category: Category;
  priority: Priority;
  location?: string | null;
  affected_item?: string | null;
  quantity?: string | null;
  reason?: string | null;
  responsible_person?: string | null;
  shift_type: string;
  logged_by: string;
}

export interface QueryFilters {
  category?: string | null;
  status?: string | null;
  shift_type?: string | null;
  location?: string | null;
  affected_item?: string | null;
  reporter?: string | null;
  is_pending_only: boolean;
}

export interface VoiceQueryResponse {
  query: string;
  extracted_intent: string;
  search_filters: QueryFilters;
  answer: string;
  matching_records: OperationalEntry[];
  total_matches: number;
  clarification_needed: boolean;
  clarification_prompt?: string | null;
}

export interface ConversationalTurn {
  id: string;
  query: string;
  answer: string;
  timestamp: string;
  records: OperationalEntry[];
  intent: string;
}

export interface VoiceProcessResponse {
  parsed_title: string;
  category: Category;
  priority: Priority;
  location?: string | null;
  affected_item?: string | null;
  quantity?: string | null;
  reason?: string | null;
  responsible_person?: string | null;
  original_transcript: string;
  detected_keywords: string[];
  auto_committed: boolean;
  entry?: OperationalEntry | null;
}

export interface ShiftHandover {
  id: number;
  shift_type: string;
  shift_date: string;
  outgoing_lead: string;
  incoming_lead: string;
  summary: string;
  open_items_count: number;
  notes?: string | null;
  created_at: string;
}

export interface ShiftHandoverSummary {
  open_entries_count: number;
  urgent_entries_count: number;
  active_shift: string;
  current_date: string;
  pending_entries: OperationalEntry[];
}

export interface ActivityLog {
  id: number;
  action: string;
  entity_type: string;
  entity_id?: number | null;
  details: string;
  created_at: string;
}

export interface HealthResponse {
  status: string;
  project: string;
  version: string;
  database: string;
  timestamp: string;
}

// Milestone 4: Intelligent Shift Handover Briefing Types
export interface ShiftBriefingRequest {
  incoming_shift?: string;
  language?: string;
}

export interface ShiftBriefingCategorized {
  pending_orders: OperationalEntry[];
  kitchen_equipment: OperationalEntry[];
  supplier_delivery: OperationalEntry[];
  customer_front_of_house: OperationalEntry[];
  carried_forward: OperationalEntry[];
  recently_resolved: OperationalEntry[];
}

export interface ShiftBriefingResponse {
  incoming_shift: string;
  previous_shift: string;
  total_unresolved_count: number;
  high_priority_count: number;
  spoken_summary: string;
  categorized_items: ShiftBriefingCategorized;
  all_unresolved: OperationalEntry[];
  clarification_needed: boolean;
  clarification_prompt?: string | null;
}
