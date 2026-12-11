"use client";

import { DynamicModal } from "@mono/ui";
import { cn } from "@mono/utils";
import Image from "next/image";
import { useEffect, useState } from "react";

import { APP_NAME } from "@/lib/app-config";

import { appVersion } from "../app-version";

const MARK = "/brand/monexa-mark.png";
const LOGO = "/brand/monexa-logo.png";

/** "powered by [M] Monexa · v0.1.0": the quiet credit under the login card. */
export function PoweredBy({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "flex items-center justify-center gap-1.5 text-xs text-muted-foreground",
        className
      )}
    >
      <span>powered by</span> <Image src={MARK} alt="" width={16} height={16} className="size-4" />{" "}
      <span className="font-semibold text-foreground">Monexa</span> <span aria-hidden>·</span>{" "}
      <span>{`v${appVersion()}`}</span>
    </p>
  );
}

/** A list search for "monexa" finds us instead of nothing. */
export function isMonexaSearch(search: string): boolean {
  return search.trim().toLowerCase() === "monexa";
}

/** What an empty "monexa" search shows. */
export function MonexaHello() {
  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center">
      <Image src={MARK} alt="Monexa" width={56} height={56} className="size-14" />
      <p className="max-w-xs text-sm text-muted-foreground">
        Hai! Yang Anda cari ada di balik layar: aplikasi ini dibuat oleh{" "}
        <span className="font-semibold text-foreground">Monexa</span>.
      </p>
    </div>
  );
}

const KONAMI = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
];

/** Once per page load, however often the shell remounts. */
let greeted = false;

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/**
 * Two easter eggs for the signed-in shell: a console greeting for whoever opens DevTools, and
 * the Konami code (↑↑↓↓←→←→BA, outside form fields) opening a "Powered by Monexa" card.
 */
export function MonexaEgg() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (greeted) return;
    greeted = true;
    console.info(
      "%cMonexa%c Halo, pengembang! Admin ini dibuat oleh Monexa digital solutions.",
      "color:#0b97b5;font-weight:800;font-size:16px",
      "color:inherit"
    );
  }, []);

  useEffect(() => {
    let at = 0;
    const onKey = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (key === KONAMI[at]) at += 1;
      else at = key === KONAMI[0] ? 1 : 0;
      if (at === KONAMI.length) {
        at = 0;
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <DynamicModal open={open} onOpenChange={setOpen} title="Powered by Monexa" footer={<span />}>
      <div className="flex flex-col items-center gap-4 py-2 text-center">
        <div className="rounded-2xl bg-white px-6 py-4 shadow-xs">
          <Image
            src={LOGO}
            alt="Monexa digital solutions"
            width={240}
            height={71}
            className="h-auto w-60"
          />
        </div>
        <p className="text-sm text-muted-foreground">
          ↑ ↑ ↓ ↓ ← → ← → B A. Anda menemukan kami! Terima kasih sudah memakai admin ini.
        </p>
        <p className="font-mono text-xs text-muted-foreground">{`${APP_NAME} v${appVersion()}`}</p>
      </div>
    </DynamicModal>
  );
}
