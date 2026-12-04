"use client";

import { useEffect, useState } from "react";

/** Formats a timestamp in the viewer's local time zone (avoids server-UTC confusion). */
export function LocalTime({ iso, withTime = true }: { iso: string | null; withTime?: boolean }) {
  const [text, setText] = useState<string>("");
  useEffect(() => {
    if (!iso) return;
    const d = new Date(iso);
    setText(
      d.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
      }),
    );
  }, [iso, withTime]);
  if (!iso) return <span className="text-muted">—</span>;
  return <time dateTime={iso}>{text || iso.slice(0, 10)}</time>;
}

/** datetime-local input pre-filled in local time, plus the browser's UTC offset for the server. */
export function FollowUpInput({ iso }: { iso: string | null }) {
  const [value, setValue] = useState("");
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    setOffset(new Date().getTimezoneOffset());
    if (iso) {
      const d = new Date(iso);
      const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
      setValue(local.toISOString().slice(0, 16));
    }
  }, [iso]);
  return (
    <>
      <input
        id="next_follow_up"
        type="datetime-local"
        name="next_follow_up"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-white px-3"
      />
      <input type="hidden" name="tz_offset" value={offset} />
    </>
  );
}
