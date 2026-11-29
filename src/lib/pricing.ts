// Formules recruteurs — rapport de mise à jour ZAOKI, §4. Tarifs INDICATIFS, à valider avant le lancement commercial.
// L'API n'expose pas encore de liste publique des plans : à remplacer par un appel API quand elle existera.
// Les plans réellement appliqués (quotas, durées) se gèrent dans l'administration : /admin/abonnements.

export type PricingPlan = {
  name: string;
  price: string;
  period?: string;
  limit: string;
  features: string[];
  highlight?: boolean;
  cta: string;
};

export const PRICING: PricingPlan[] = [
  {
    name: "Publication ponctuelle",
    price: "5 000",
    limit: "1 offre pendant 30 jours",
    features: ["Idéal pour un recrutement unique", "Offre vérifiée et modérée", "Candidatures illimitées", "Suivi des candidatures et entretiens"],
    cta: "Publier une offre",
  },
  {
    name: "Starter",
    price: "15 000",
    period: "/ mois",
    limit: "Jusqu'à 3 offres actives",
    features: ["Tout de la publication ponctuelle", "Badge entreprise vérifiée", "Planification des entretiens", "Notifications par e-mail"],
    cta: "Choisir Starter",
  },
  {
    name: "Business",
    price: "35 000",
    period: "/ mois",
    limit: "Jusqu'à 10 offres actives",
    features: ["Tout Starter", "Plusieurs recruteurs dans l'équipe", "Recherche de profils candidats", "Statistiques de vos offres"],
    highlight: true,
    cta: "Choisir Business",
  },
  {
    name: "Enterprise",
    price: "À partir de 75 000",
    period: "/ mois",
    limit: "Offre adaptée à vos besoins",
    features: ["Volume d'offres sur mesure", "Accompagnement dédié", "Équipes et sites multiples", "Facturation adaptée"],
    cta: "Nous contacter",
  },
];
