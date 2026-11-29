import type { JobOffer } from "./types";

const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export const formatDate = (d?: string | null) => (d ? dateFmt.format(new Date(d)) : "—");
export const formatDateTime = (d?: string | null) => (d ? dateTimeFmt.format(new Date(d)) : "—");

export function timeAgo(d?: string | null): string {
  if (!d) return "";
  const diff = (Date.now() - new Date(d).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });
  if (diff < 3600) return rtf.format(-Math.max(1, Math.round(diff / 60)), "minute");
  if (diff < 86400) return rtf.format(-Math.round(diff / 3600), "hour");
  if (diff < 86400 * 30) return rtf.format(-Math.round(diff / 86400), "day");
  if (diff < 86400 * 365) return rtf.format(-Math.round(diff / (86400 * 30)), "month");
  return rtf.format(-Math.round(diff / (86400 * 365)), "year");
}

const PERIODS: Record<string, string> = { month: "/ mois", day: "/ jour", hour: "/ heure", mission: "/ mission" };

export function formatSalary(salary: JobOffer["salary"]): string | null {
  if (!salary) return null;
  const n = (v: number) => new Intl.NumberFormat("fr-FR").format(v);
  const cur = salary.currency === "XAF" ? "FCFA" : salary.currency;
  const period = salary.period ? ` ${PERIODS[salary.period] ?? ""}` : "";
  if (salary.min && salary.max) return `${n(salary.min)} – ${n(salary.max)} ${cur}${period}`;
  if (salary.min) return `À partir de ${n(salary.min)} ${cur}${period}`;
  if (salary.max) return `Jusqu'à ${n(salary.max)} ${cur}${period}`;
  return null;
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

// Libellés des niveaux d'études (miroir de App\Enums\EducationLevel)
export const EDUCATION_LABELS: Record<string, string> = {
  none: "Sans diplôme",
  cepe: "CEPE",
  bepc: "BEPC",
  bac: "Baccalauréat",
  bac_2: "Bac+2 (BTS, DUT)",
  licence: "Licence (Bac+3)",
  master: "Master (Bac+5)",
  doctorate: "Doctorat",
};

export const AVAILABILITY_LABELS: Record<string, string> = {
  immediate: "Immédiate",
  within_1_month: "Sous 1 mois",
  within_3_months: "Sous 3 mois",
  not_available: "Non disponible",
};

// Statuts → ton de couleur du badge
export const STATUS_TONE: Record<string, Tone> = {
  // Offres
  draft: "neutral",
  pending: "amber",
  published: "green",
  rejected: "red",
  suspended: "red",
  expired: "neutral",
  closed: "neutral",
  // Candidatures
  received: "blue",
  reviewing: "amber",
  shortlisted: "violet",
  interview: "violet",
  accepted: "green",
  withdrawn: "neutral",
  // Entreprises
  verified: "green",
  unverified: "neutral",
  // Entretiens
  proposed: "amber",
  confirmed: "green",
  reschedule_requested: "amber",
  cancelled: "red",
  completed: "neutral",
  declined: "red",
  paid: "green",
  refunded: "neutral",
  // Signalements
  new: "blue",
  in_progress: "amber",
  resolved: "green",
  // Comptes / abonnements
  active: "green",
  locked: "amber",
};

export type Tone = "neutral" | "green" | "amber" | "red" | "blue" | "violet";

export const VERIFICATION_LABELS: Record<string, string> = {
  unverified: "Non vérifiée",
  pending: "En attente",
  verified: "Vérifiée",
  rejected: "Rejetée",
  suspended: "Suspendue",
};

export const JOB_STATUS_LABELS: Record<string, string> = {
  draft: "Brouillon",
  pending: "En attente de modération",
  published: "Publiée",
  rejected: "Rejetée",
  suspended: "Suspendue",
  expired: "Expirée",
  closed: "Clôturée",
};

export const APPLICATION_STATUS_LABELS: Record<string, string> = {
  received: "Reçue",
  reviewing: "En cours d'examen",
  shortlisted: "Présélectionnée",
  interview: "Entretien",
  accepted: "Retenue",
  rejected: "Refusée",
  withdrawn: "Retirée",
};

export const REPORT_STATUS_LABELS: Record<string, string> = {
  new: "Nouveau",
  in_progress: "En cours",
  resolved: "Résolu",
  rejected: "Rejeté",
};

export const REPORTABLE_LABELS: Record<string, string> = {
  job_offer: "Offre",
  company: "Entreprise",
  user: "Utilisateur",
};

export const ACCOUNT_STATUS_LABELS: Record<string, string> = {
  active: "Actif",
  suspended: "Suspendu",
  locked: "Verrouillé (1 min)",
  blocked: "Bloqué (trop de tentatives)",
};

export const ROLE_LABELS: Record<string, string> = {
  candidate: "Candidat",
  recruiter: "Recruteur",
  moderator: "Modérateur",
  admin: "Administrateur",
};

export const MEMBER_ROLE_LABELS: Record<string, string> = {
  owner: "Propriétaire",
  admin: "Administrateur",
  recruiter: "Recruteur",
};

export const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
  pending: "En attente",
  active: "Actif",
  expired: "Expiré",
  cancelled: "Annulé",
};

export const BILLING_PERIOD_LABELS: Record<string, string> = {
  monthly: "Mensuel",
  yearly: "Annuel",
  one_time: "Paiement unique",
};

export const LANGUAGE_LEVEL_LABELS: Record<string, string> = {
  basic: "Notions",
  intermediate: "Intermédiaire",
  fluent: "Courant",
  native: "Langue maternelle",
};

export function formatMoney(amount: number | null | undefined, currency = "XAF"): string {
  if (amount == null) return "—";
  const cur = currency === "XAF" ? "FCFA" : currency;
  return `${new Intl.NumberFormat("fr-FR").format(amount)} ${cur}`;
}

export const INVOICE_STATUS_LABELS: Record<string, string> = {
  pending: "En attente de paiement",
  paid: "Payée",
  cancelled: "Annulée",
  refunded: "Remboursée",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  mobile_money: "Mobile Money",
  bank_transfer: "Virement bancaire",
  cash: "Espèces",
  manual: "Autre (manuel)",
};

export const SANCTION_LABELS: Record<string, string> = {
  none: "Aucune sanction",
  suspend_job_offer: "Suspendre l'offre",
  close_job_offer: "Clôturer l'offre",
  suspend_company: "Suspendre l'entreprise",
  suspend_user: "Suspendre le compte",
};

/** Résumé lisible d'une formule (quota, durée, équipe). */
export function planSummary(p: { max_active_jobs: number | null; job_duration_days: number; max_recruiters: number | null; billing_period: string; features?: { jobs_per_subscription?: number } | null }): string[] {
  const out: string[] = [];
  const perSub = p.features?.jobs_per_subscription;
  if (perSub) out.push(`${perSub} offre${perSub > 1 ? "s" : ""} sur la période`);
  else out.push(p.max_active_jobs == null ? "Offres sur mesure" : `Jusqu'à ${p.max_active_jobs} offre${p.max_active_jobs > 1 ? "s" : ""} active${p.max_active_jobs > 1 ? "s" : ""}`);
  out.push(`Publication ${p.job_duration_days} jours`);
  out.push(p.max_recruiters == null ? "Recruteurs illimités" : `${p.max_recruiters} recruteur${p.max_recruiters > 1 ? "s" : ""}`);
  return out;
}
