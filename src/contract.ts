// What all the parts share. It is explained in docs/contract.md.

export const PARTS = ["face", "hair", "hat", "shirt", "pants", "shoes", "props", "sign", "gunpowder"] as const;
export type Part = (typeof PARTS)[number];

/** The parts with pieces in `PIECES`, from design/doll.js. */
export const WEARABLE_PARTS = ["face", "hair", "hat", "shirt", "pants", "shoes", "props"] as const;

/** The parts where the contributor picks the cloth color. */
export const COLORED_PARTS: readonly Part[] = ["hat", "shirt", "pants"];

/** The parts that can repeat on the same viejo. */
export const REPEATABLE_PARTS: readonly Part[] = ["props", "gunpowder"];

/** How many characters fit in each text, counted the way `maxlength` does. */
export const LIMITS = { name: 24, phrase: 100, author: 20, sign: 34, message: 60 } as const;

/** A high cap, only so nobody can take a viejo down with contributions. */
export const MAX_CONTRIBUTIONS = 500;

export interface Contribution {
  n: number;
  /** Up to 20 characters. */
  author: string;
  part: Part;
  /** Name of the piece in design/doll.js: from `PIECES`, or from `POWDER` for gunpowder. For the sign it is "sign". */
  piece: string;
  /** Hat, shirt and pants only: a name from `CLOTH_COLORS`. */
  color?: string;
  /** Sign only: what it says, up to 34 characters. */
  text?: string;
  /** A wish for the New Year, up to 60 characters. It is null until `burnsAt`, and missing when there is none. */
  message?: string | null;
}

export interface Viejo {
  id: string;
  /** Up to 24 characters. */
  name: string;
  /** Up to 100 characters. */
  phrase: string | null;
  /** Instant in UTC, in milliseconds. */
  burnsAt: number;
  contributions: Contribution[];
}

/** What the creator of a viejo receives. It is the only time the server sends the keys. */
export interface CreatedViejo {
  id: string;
  viewUrl: string;
  /** The view link, with the key after `#build=`. */
  buildUrl: string;
  /** The owner's key: it removes pieces, replaces the build link or deletes the viejo. */
  ownerCode: string;
}

/** Why someone reports a viejo. */
export const REPORT_REASONS = ["insult", "person", "sexual", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** What a moderator reads to decide: everything people wrote on a viejo, and why it was reported. */
export interface ReportedViejo {
  id: string;
  name: string;
  phrase: string | null;
  sign: string | null;
  authors: string[];
  /** The wishes, only once midnight has opened them. */
  wishes: string[];
  /** How many times each reason came in. */
  reasons: Partial<Record<ReportReason, number>>;
  /** The last report, in milliseconds. Null when nobody reported it. */
  reportedAt: number | null;
  hidden: boolean;
}

/** What a moderator did with a viejo: hide him, or leave him in sight. */
export interface Decision {
  /** The name of the viejo. */
  viejo: string;
  hidden: boolean;
  /** The name of the phone that did it, as it was written down when it got permission. */
  moderator: string;
  /** In milliseconds. */
  at: number;
}

export interface Moderation {
  viejos: ReportedViejo[];
  /** The latest first. */
  decisions: Decision[];
}

export interface MapPoint {
  id: number;
  name: string;
  burnsAt: number;
  gunpowder: number;
}

/** A viejo on the map: only the doll, with no name, sign, texts or link. */
export interface MapFigure {
  pieces: Pick<Contribution, "part" | "piece" | "color">[];
}

/** This long before midnight, in milliseconds, the fuse is lit and nothing else fits. The show starts a minute later, and
 *  until then every phone gets the whole list, so they all burn the same viejo. */
export const CLOSES_BEFORE = 120_000;

/** Midnight of December 31, 2026 in Nicaragua. */
export const NICARAGUA_MIDNIGHT = Date.UTC(2027, 0, 1, 6);
