import { redirect } from "next/navigation";

/** Install flow lives on the landing page — keep legacy URL working */
export default function InstallRedirect() {
  redirect("/#start");
}
