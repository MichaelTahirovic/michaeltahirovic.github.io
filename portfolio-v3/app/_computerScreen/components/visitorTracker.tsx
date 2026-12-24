"use client";

import { useEffect } from "react";
import { recordAndFetchVisitorCount } from "@/app/_computerScreen/utils/visitorCounter";

export default function VisitorTracker() {
  useEffect(() => {
    void recordAndFetchVisitorCount();
  }, []);

  return null;
}
