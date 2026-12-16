"use client";

import { cn } from "@mono/utils";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { APP_NAME } from "@/lib/app-config";

export const OMZA_LOGO = "/brand/omza-logo.png";
export const OMZA_LOGO_DARK = "/brand/omza-logo-dark.png";
// Intrinsic size of both Omza files (trimmed wordmark, 240 px tall).
const OMZA_WIDTH = 657;
const OMZA_HEIGHT = 240;

/**
 * The panel's logo. The company's own when it may have one (`getPanelLogoUrl`): the org's logo served by
 * monexa-auth, the default in light mode and the white `?variant=dark` one in dark mode
 * (a missing dark variant falls back to the default). The Omza logo otherwise, also when
 * the company's fails to load. Never a broken-image icon. `className` sizes every image.
 */
export function AppLogo({
  companyLogoUrl,
  className,
}: {
  companyLogoUrl: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const [darkFailed, setDarkFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  const darkImg = useRef<HTMLImageElement>(null);

  // Server-rendered pages: a 404 that lands before hydration fires its error event before
  // React listens, so check each image's state once mounted too.
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth === 0) setFailed(true);
    if (darkImg.current?.complete && darkImg.current.naturalWidth === 0) setDarkFailed(true);
  }, []);

  if (!companyLogoUrl || failed) {
    return (
      <>
        <Image
          src={OMZA_LOGO}
          alt={APP_NAME}
          width={OMZA_WIDTH}
          height={OMZA_HEIGHT}
          className={cn(className, "dark:hidden")}
        />
        <Image
          src={OMZA_LOGO_DARK}
          alt={APP_NAME}
          width={OMZA_WIDTH}
          height={OMZA_HEIGHT}
          className={cn(className, "hidden dark:block")}
        />
      </>
    );
  }
  return (
    <>
      {/* biome-ignore lint/performance/noImgElement: cross-origin logo from the auth portal; next/image would need a remotePatterns entry per deployment for a tiny cached file. */}
      <img
        ref={img}
        src={companyLogoUrl}
        alt="Logo perusahaan"
        onError={() => setFailed(true)}
        className={cn(className, !darkFailed && "dark:hidden")}
      />
      {!darkFailed && (
        // biome-ignore lint/performance/noImgElement: same cross-origin logo, white variant.
        <img
          ref={darkImg}
          src={`${companyLogoUrl}?variant=dark`}
          alt="Logo perusahaan"
          onError={() => setDarkFailed(true)}
          className={cn(className, "hidden dark:block")}
        />
      )}
    </>
  );
}
