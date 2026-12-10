import StudioShell from '../StudioShell';
import { CORE_V2_PREVIEW } from '@/lib/catalogMode';
import { notFound } from 'next/navigation';
export default function CatalogShell({ children }) {
  if (!CORE_V2_PREVIEW) notFound();
  return <StudioShell><div className="cms-page-container">{children}</div></StudioShell>;
}
