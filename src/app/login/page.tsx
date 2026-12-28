import { redirect } from "next/navigation";

/** The prototype has no sign-in. Demo Access replaces the login page. */
export default function LoginPage() {
  redirect("/demo");
}
