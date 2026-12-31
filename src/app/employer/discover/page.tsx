"use client";

import { ShowcaseFeed, useFeed } from "@/components/showcase/feed";

export default function EmployerDiscover() {
  const items = useFeed();
  return (
    <div className="-mb-16 -mt-6 sm:-mt-8">
      <ShowcaseFeed items={items} />
    </div>
  );
}
