"use client";

import { useEffect, useState } from "react";

/** True after the first client-side paint. Used to drive CSS-transition-based
 * entrance animations, which are more reliable than JS-driven opacity tweens. */
export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: this is the mount detector itself.
    setMounted(true);
  }, []);
  return mounted;
}
