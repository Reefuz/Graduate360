"use client";

import { ShowcaseFeed, useFeed } from "@/components/showcase/feed";

export default function StudentShowcase() {
  const items = useFeed();
  // Cancel the <main> vertical padding so the feed meets the header and the viewport edge.
  return (
    <div className="-mb-16 -mt-6 sm:-mt-8">
      <ShowcaseFeed items={items} />
    </div>
  );
}
