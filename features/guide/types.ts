import type { OrderStatus } from "@mono/commerce";

/** The three parts of the Panduan page, named by the job, not by a shop's own role names. */
export type GuideSectionId = "setup" | "daily" | "platform";

export type GuideSection = { id: GuideSectionId; title: string; hint: string };

/**
 * One numbered step. `href` hides the step when the user cannot open that screen;
 * `saasOnly` hides it in a single-shop (jual putus) deployment; `supportOnly` hides it when the
 * deployment has no "Bantuan" button.
 */
export type GuideStep = { text: string; href?: string; saasOnly?: boolean; supportOnly?: boolean };

/** A row of order statuses, in the order an order moves through them. */
export type GuideFlow = { title: string; statuses: OrderStatus[] };

/**
 * A guide for one screen. It has no permission field: it is visible exactly when its `href`
 * is visible in the sidebar, so the guide and the menu cannot disagree.
 */
export type GuideTopic = {
  id: string;
  section: GuideSectionId;
  title: string;
  summary: string;
  href: string;
  /** Button text after "Buka ", e.g. "Pesanan". */
  linkLabel: string;
  steps: GuideStep[];
  /** A plain string always shows; a GuideStep note follows the same rule as a step. */
  notes?: (string | GuideStep)[];
  flows?: GuideFlow[];
};

export type VisibleTopic = Omit<GuideTopic, "steps" | "notes"> & {
  steps: string[];
  notes?: string[];
};

export type VisibleSection = GuideSection & { topics: VisibleTopic[] };
