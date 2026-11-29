// Types alignés sur les ressources API du backend Laravel (app/Http/Resources)

export type Option = { value: string; label: string };

export type Reference = {
  id: number;
  name: string;
  slug?: string;
  level?: string;
  is_required?: boolean;
};

export type Paginated<T> = {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
};

export type CompanyMember = { id: number; name: string; email: string; role: string };

export type Company = {
  id: number;
  public_name: string;
  legal_name?: string;
  registration_number?: string;
  slug: string;
  description: string | null;
  sector?: Reference | null;
  city?: Reference | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  whatsapp_link: string | null;
  website: string | null;
  size_range: string | null;
  is_verified: boolean;
  verification_status?: string;
  can_publish?: boolean;
  can_publish_unverified?: boolean;
  my_role?: string;
  members?: CompanyMember[];
  created_at: string;
};

export type JobOfferStatus =
  | "draft"
  | "pending"
  | "published"
  | "rejected"
  | "suspended"
  | "expired"
  | "closed";

export type JobOffer = {
  id: number;
  slug: string;
  title: string;
  summary: string | null;
  description: string;
  type: string;
  type_label: string;
  contract_type: string | null;
  contract_type_label: string | null;
  company?: Company;
  city?: Reference | null;
  sector?: Reference | null;
  location: string | null;
  is_remote: boolean;
  education_level: string | null;
  min_experience_years: number | null;
  salary: { min: number | null; max: number | null; currency: string; period: string | null } | null;
  positions: number;
  /** Nombre maximum de candidatures (null = illimité) et places restantes. */
  max_applications: number | null;
  places_left: number | null;
  is_full: boolean;
  filled_at: string | null;
  skills?: Reference[];
  published_at: string | null;
  expires_at: string | null;
  is_open: boolean;
  status?: JobOfferStatus;
  status_label?: string;
  moderation_reason?: string | null;
  applications_count?: number;
  views_count?: number;
  created_at: string;
  updated_at: string;
};

export type Resume = {
  id: number;
  title: string | null;
  original_name: string;
  mime_type: string;
  size: number;
  is_default: boolean;
  created_at: string;
};

export type CandidateProfile = {
  id: number;
  first_name: string;
  last_name: string;
  headline: string | null;
  bio: string | null;
  email?: string;
  phone?: string | null;
  whatsapp?: string | null;
  whatsapp_link?: string;
  city?: Reference | null;
  address?: string | null;
  birth_date?: string | null;
  availability: string | null;
  education_level: string | null;
  years_of_experience: number | null;
  visibility: string;
  contact_consent: boolean;
  portfolio_links: { label: string; url: string }[];
  skills?: Reference[];
  experiences?: Experience[];
  educations?: Education[];
  languages?: CandidateLanguage[];
  certifications?: Certification[];
  resumes?: Resume[];
  updated_at: string;
};

export type Interview = {
  id: number;
  application_id: number;
  scheduled_at: string;
  duration_minutes: number | null;
  mode: string;
  mode_label: string;
  location: string | null;
  meeting_url: string | null;
  phone: string | null;
  instructions: string | null;
  status: string;
  status_label: string;
  candidate_comment: string | null;
  cancellation_reason?: string | null;
  responded_at: string | null;
};

export type Application = {
  id: number;
  status: string;
  status_label: string;
  is_final: boolean;
  allowed_transitions?: string[];
  cover_message: string | null;
  job_offer?: JobOffer;
  candidate?: CandidateProfile;
  resume?: Resume | null;
  history?: { from: string | null; to: string; to_label: string; note: string | null; date: string }[];
  interviews?: Interview[];
  status_changed_at: string | null;
  withdrawn_at: string | null;
  created_at: string;
};

export type Me = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  account_type: "candidate" | "recruiter" | "staff";
  status: string;
  email_verified: boolean;
  roles: string[];
  permissions: string[];
  capabilities: {
    is_candidate: boolean;
    is_recruiter: boolean;
    is_moderator: boolean;
    is_admin: boolean;
  };
  candidate_profile_id: number | null;
  companies: { id: number; public_name: string; slug: string; verification_status: string; role: string }[];
  notification_preferences: NotificationPreferences;
  unread_notifications: number;
  timezone?: string;
};

/** Préférences par événement : { application_received: { mail: false }, … } */
export type NotificationPreferences = Record<string, { mail?: boolean }>;

export type References = {
  cities: { id: number; name: string; slug: string }[];
  sectors: { id: number; name: string; slug: string }[];
  job_offer_types: Option[];
  contract_types: Option[];
  education_levels: Option[];
  availabilities: Option[];
  profile_visibilities: Option[];
  application_statuses: Option[];
  interview_modes: Option[];
  report_categories: Option[];
  company_document_types: Option[];
  interview_statuses?: Option[];
  invoice_statuses?: Option[];
  /** Justificatifs exigés / facultatifs pour la vérification d'une entreprise (config zaoki.verification). */
  company_verification?: {
    required_documents: Option[];
    optional_documents: Option[];
    accepted_formats?: string[] | string;
    max_size_kb?: number;
  };
};

export type AppNotification = {
  id: string;
  type: string;
  title: string | null;
  body: string | null;
  action_url: string | null;
  data?: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
};

/* ------------------------------------------------------------------ Parcours candidat */

export type Education = {
  id: number;
  institution: string;
  degree: string;
  field_of_study: string | null;
  level: string | null;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
  description: string | null;
};

export type Experience = {
  id: number;
  title: string;
  company_name: string;
  location: string | null;
  contract_type: string | null;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  description: string | null;
};

export type CandidateLanguage = { id: number; language: string; level: "basic" | "intermediate" | "fluent" | "native" };

export type Certification = {
  id: number;
  name: string;
  issuer: string | null;
  issued_at: string | null;
  expires_at: string | null;
  credential_url: string | null;
};

/* ------------------------------------------------------------------ Administration */

export type ReportableType = "job_offer" | "company" | "user";

export type Report = {
  id: number;
  reportable_type: ReportableType;
  reportable_id: number;
  reportable?: { id: number | null; label: string | null };
  category: string;
  category_label: string;
  description: string;
  status: "new" | "in_progress" | "resolved" | "rejected";
  status_label: string;
  reporter?: { id: number; name: string } | null;
  assignee?: { id: number; name: string } | null;
  resolution: string | null;
  resolved_at: string | null;
  actions?: {
    id: number;
    action: string;
    from_status: string | null;
    to_status: string | null;
    note: string | null;
    created_at: string;
    actor?: { id: number; name: string } | null;
  }[];
  created_at: string;
};

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  account_type: string;
  status: "active" | "suspended" | "locked";
  email_verified: boolean;
  roles: string[];
  created_at: string;
};

export type AdminUserDetail = {
  data: AdminUser;
  companies: { id: number; public_name: string; role: string }[];
  last_login_at: string | null;
  terms: { accepted_at: string | null; version: string | null };
  privacy: { accepted_at: string | null; version: string | null };
};

export type Plan = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  currency: string;
  billing_period: "monthly" | "yearly" | "one_time";
  max_active_jobs: number | null;
  job_duration_days: number;
  max_recruiters: number | null;
  features: string[] | null;
  is_active: boolean;
  is_default: boolean;
  sort_order: number;
};

export type Subscription = {
  id: number;
  company_id: number;
  plan_id: number;
  status: "pending" | "active" | "expired" | "cancelled";
  starts_at: string | null;
  ends_at: string | null;
  payment_reference: string | null;
  payment_method: string | null;
  payment_status: string | null;
  amount: number | null;
  notes: string | null;
  company?: { id: number; public_name: string };
  plan?: { id: number; name: string; slug: string };
  created_at: string;
};

/** Pagination brute de Laravel (réponses non encapsulées dans une ressource). */
export type LaravelPage<T> = {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
};

export type AuditLog = {
  id: number;
  action: string;
  auditable_type: string | null;
  auditable_id: number | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  reason: string | null;
  ip_address: string | null;
  user?: { id: number; name: string; email: string } | null;
  created_at: string;
};

export type RefItem = {
  id: number;
  name: string;
  slug: string;
  is_active?: boolean;
  is_validated?: boolean;
  department_id?: number | null;
};

export type Setting = { id: number; key: string; value: unknown; description: string | null; updated_at: string };

/* ------------------------------------------------------------------ Formules, abonnements, factures */

export type PlanFeatures = {
  jobs_per_subscription?: number;
  featured_jobs?: number;
  candidate_search?: boolean;
  priority_support?: boolean;
  [k: string]: unknown;
};

/** Formule publique (GET /plans). */
export type PublicPlan = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  billing_period: "monthly" | "yearly" | "one_time";
  max_active_jobs: number | null;
  job_duration_days: number;
  max_recruiters: number | null;
  features: PlanFeatures | null;
};

export type PlansResponse = {
  data: PublicPlan[];
  meta: { candidates_free: boolean; payment_methods: string[]; payment_instructions: string; note: string };
};

/** Formule en cours et quotas d'une entreprise (GET /companies/{id}/subscription). */
export type SubscriptionUsage = {
  plan: Omit<PublicPlan, "description"> | null;
  subscription: { id: number; status: string; starts_at: string | null; ends_at: string | null; is_renewal: boolean } | null;
  active_jobs: number;
  max_active_jobs: number | null;
  jobs_per_subscription: number | null;
  jobs_used_this_period: number | null;
  recruiters: number;
  max_recruiters: number | null;
  can_submit_job: boolean;
  pending_request: { id: number; plan: { id: number; slug: string; name: string }; amount: number; created_at: string } | null;
  renewal_scheduled: boolean;
};

export type InvoiceStatus = "pending" | "paid" | "cancelled" | "refunded";

export type Invoice = {
  id: number;
  number: string;
  label: string;
  amount: number;
  currency: string;
  status: InvoiceStatus;
  status_label?: string;
  payment_method: string | null;
  payment_reference: string | null;
  issued_at: string;
  due_at: string | null;
  paid_at: string | null;
  company?: { id: number; public_name: string; legal_name?: string };
  plan?: { id: number; slug: string; name: string };
};

export type InvoiceDetail = Invoice & {
  customer: { legal_name: string | null; public_name: string; registration_number: string | null; address: string | null; email: string | null; phone: string | null };
  issuer: { name: string };
  payment_instructions: string | null;
};
