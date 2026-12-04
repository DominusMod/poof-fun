import { redirect } from "next/navigation";

// Kept as a redirect so old links keep working after the Top → Mainstream rename.
export default function TopRedirect() {
  redirect("/discover/mainstream");
}
