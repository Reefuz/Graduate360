import type { Metadata } from "next";
import { NotificationsView } from "@/components/dashboard/notifications-view";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return <NotificationsView role="university" />;
}

