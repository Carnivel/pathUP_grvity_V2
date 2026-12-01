import { redirect } from "next/navigation";

export default async function StudioIndexRedirect({ searchParams }) {
  const params = (await searchParams) || {};
  if (params.status) {
    const qs = new URLSearchParams(params).toString();
    redirect(`/studio/articles?${qs}`);
  }
  redirect("/studio/dashboard");
}
