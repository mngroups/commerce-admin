"use client";

import { Button, Collapsible, CollapsibleContent, CollapsibleTrigger, PlainButton } from "@mono/ui";
import { ChevronDown } from "lucide-react";
import Link from "next/link";

import type { VisibleTopic } from "../types";
import { GuideFlow } from "./guide-flow";

/** One guide: a title row that opens to numbered steps, flows, notes and a link to the screen. */
export function GuideTopicCard({
  topic,
  open,
  onOpenChange,
}: {
  topic: VisibleTopic;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Collapsible
      open={open}
      onOpenChange={onOpenChange}
      id={topic.id}
      data-testid={`guide-topic-${topic.id}`}
      className="scroll-mt-20 rounded-lg border bg-card"
    >
      <CollapsibleTrigger asChild>
        <PlainButton
          type="button"
          data-topic-title={topic.title}
          className="flex w-full min-w-0 items-start gap-3 p-4 text-left"
        >
          <span className="min-w-0 flex-1">
            <span className="block font-medium break-words">{topic.title}</span>
            <span className="block text-sm break-words text-muted-foreground">{topic.summary}</span>
          </span>
          <ChevronDown
            aria-hidden
            className={open ? "mt-0.5 size-4 shrink-0 rotate-180" : "mt-0.5 size-4 shrink-0"}
          />
        </PlainButton>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-4 border-t px-4 pt-4 pb-4">
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          {topic.steps.map((step) => (
            <li key={step} className="break-words">
              {step}
            </li>
          ))}
        </ol>
        {topic.flows?.map((flow) => (
          <GuideFlow key={flow.title} flow={flow} />
        ))}
        {topic.notes && (
          <div className="space-y-1.5">
            <p className="text-sm font-medium">Perlu diingat</p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {topic.notes.map((note) => (
                <li key={note} className="break-words">
                  {note}
                </li>
              ))}
            </ul>
          </div>
        )}
        <Button asChild variant="outline" size="sm" className="max-md:w-full">
          <Link href={topic.href}>Buka {topic.linkLabel}</Link>
        </Button>
      </CollapsibleContent>
    </Collapsible>
  );
}
