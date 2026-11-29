import { ImageResponse } from "next/og";
import { OG_SIZE, OgCard } from "@/lib/og";

export const alt = "ZAOKI — offres d'emploi et de stage au Congo";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    <OgCard eyebrow="Emplois · Stages · Premier emploi" title="Votre prochain poste commence ici." footer="Brazzaville · Pointe-Noire · tout le Congo" />,
    size,
  );
}
