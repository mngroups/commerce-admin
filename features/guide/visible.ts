import type { GuideSection, GuideStep, GuideTopic, VisibleSection, VisibleTopic } from "./types";

/**
 * The sections and topics this user may read: a topic when its screen is open to them, a step
 * when its own screen is (and it is not SaaS-only in a single-shop deployment, nor about the
 * Bantuan button in a deployment without one). Empty topics and
 * sections drop out; order is kept.
 */
export function visibleSections(
  sections: GuideSection[],
  topics: GuideTopic[],
  canOpen: (href: string) => boolean,
  singleShop: boolean,
  support = false
): VisibleSection[] {
  const shown = (items: (string | GuideStep)[]) =>
    items
      .map((item) => (typeof item === "string" ? { text: item } : item))
      .filter(
        (step) =>
          (!step.href || canOpen(step.href)) &&
          !(singleShop && step.saasOnly) &&
          !(step.supportOnly && !support)
      )
      .map((step) => step.text);
  const visible: VisibleTopic[] = topics
    .filter((topic) => canOpen(topic.href))
    .map((topic) => ({
      ...topic,
      steps: shown(topic.steps),
      notes: topic.notes && shown(topic.notes).length > 0 ? shown(topic.notes) : undefined,
    }))
    .filter((topic) => topic.steps.length > 0);
  return sections
    .map((section) => ({ ...section, topics: visible.filter((t) => t.section === section.id) }))
    .filter((section) => section.topics.length > 0);
}

const normalize = (text: string) => text.replace(/[“”→]/g, " ").replace(/\s+/g, " ").toLowerCase();

/** Whether a topic's title, summary, steps or notes contain the query (case and quotes ignored). */
export function matchTopic(topic: VisibleTopic, query: string): boolean {
  const q = normalize(query).trim();
  if (!q) return true;
  const haystack = normalize(
    [topic.title, topic.summary, ...topic.steps, ...(topic.notes ?? [])].join(" ")
  );
  return haystack.includes(q);
}
