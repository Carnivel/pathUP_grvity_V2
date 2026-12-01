import { redirect } from "next/navigation";

export default async function StudioArticleLegacyDetailRedirect({ params }) {
  const { id } = await params;
  redirect(`/studio/articles/${id}/edit`);
}
