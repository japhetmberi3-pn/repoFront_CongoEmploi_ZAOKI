// Seuils des relances automatiques — miroir de config/congo.php (automation) côté backend.
// À ajuster ici si les variables d'environnement du backend changent.

export const AUTOMATION = {
  jobExpiryWarningDays: 3, // JOB_EXPIRY_WARNING_DAYS
  draftReminderDays: 30, // DRAFT_REMINDER_DAYS
  draftPurgeDays: 90, // DRAFT_PURGE_DAYS
  interviewReminderHours: 48, // INTERVIEW_REMINDER_HOURS
};

const DAY = 86_400_000;

/** Nombre de jours (arrondi au supérieur) avant une date ; négatif si dépassée. */
export function daysUntil(date: string | null | undefined): number | null {
  if (!date) return null;
  return Math.ceil((new Date(date).getTime() - Date.now()) / DAY);
}

/** Offre publiée qui expire bientôt ? Renvoie le nombre de jours restants, sinon null. */
export function expiringSoon(job: { status?: string; expires_at: string | null }): number | null {
  if (job.status !== "published") return null;
  const d = daysUntil(job.expires_at);
  return d !== null && d >= 0 && d <= AUTOMATION.jobExpiryWarningDays ? d : null;
}

/** Date de suppression automatique prévue d'un brouillon (90 jours sans modification). */
export function draftPurgeDate(job: { status?: string; updated_at: string }): Date | null {
  if (job.status !== "draft") return null;
  return new Date(new Date(job.updated_at).getTime() + AUTOMATION.draftPurgeDays * DAY);
}

export const inDays = (d: number) => (d <= 0 ? "aujourd'hui" : d === 1 ? "demain" : `dans ${d} jours`);
