import { notFound } from 'next/navigation';
import ProposalDetail from '../ProposalDetail';
import CatalogShell from '../CatalogShell';
export default async function Page({ params }) {
  const { id } = await params;
  if (!/^[1-9][0-9]*$/.test(id)) notFound();
  return <CatalogShell><ProposalDetail id={id} /></CatalogShell>;
}
