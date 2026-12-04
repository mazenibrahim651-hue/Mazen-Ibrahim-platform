"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { track, type EventName } from "@/lib/analytics";

type Props = ComponentProps<"a"> & {
  href: string;
  event?: EventName;
  eventProps?: Record<string, string | number>;
  external?: boolean;
};

/** Link that records an analytics event (consent permitting) on click. */
export function TrackedLink({ href, event = "cta_click", eventProps, external, onClick, ...rest }: Props) {
  const handle: Props["onClick"] = (e) => {
    track(event, eventProps);
    onClick?.(e);
  };
  if (external || /^https?:/.test(href)) {
    return <a href={href} target="_blank" rel="noopener noreferrer" onClick={handle} {...rest} />;
  }
  return <Link href={href} onClick={handle} {...rest} />;
}
