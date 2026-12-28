import type { ReportReason } from "./contract";

/** What each reason says on the screen, for who reports and for who decides. */
export const REASONS: Record<ReportReason, string> = {
  insult: "Insulta o amenaza",
  person: "Se burla de alguien o da sus datos",
  sexual: "Tiene algo sexual",
  other: "Otra cosa",
};
