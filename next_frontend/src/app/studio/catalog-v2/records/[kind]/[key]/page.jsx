import { notFound } from 'next/navigation';
import { RecordDetail } from '../../../Records';
import CatalogShell from '../../../CatalogShell';
export default async function Page({ params }) {
  const { kind, key } = await params;
  if (!/^[a-z_]+$/.test(kind) || !/^[0-9a-f-]{36}$/.test(key)) notFound();
  return <CatalogShell><RecordDetail kind={kind} objectKey={key} /></CatalogShell>;
}
