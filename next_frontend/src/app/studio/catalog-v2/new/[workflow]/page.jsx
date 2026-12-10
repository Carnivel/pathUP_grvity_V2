import { Suspense } from 'react';
import GuidedForm from '../../GuidedForm';
import CatalogShell from '../../CatalogShell';
import { Loading } from '../../shared';
export default async function Page({ params }) {
  const { workflow } = await params;
  return <CatalogShell><Suspense fallback={<Loading />}><GuidedForm workflow={workflow} /></Suspense></CatalogShell>;
}
