import { notFound } from 'next/navigation';
import Link from 'next/link';
import { fetchAPI } from '../../../lib/api';
import { CORE_V2_PREVIEW } from '../../../lib/catalogMode';

export default async function UniversityPage({ params }) {
    const { id } = await params;
    if (!CORE_V2_PREVIEW || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) notFound();
    const university = await fetchAPI(`/v2/catalog/universities/${encodeURIComponent(id)}/`);
    if (!university) notFound();
    if (university._error) return <p role="status">Verified university information is temporarily unavailable.</p>;

    return (
        <main className="container">
            <Link href="/colleges">Browse Colleges</Link>
            <h1>{university.name}</h1>
            <dl><dt>Institution type</dt><dd>University</dd><dt>Country code</dt><dd>{university.country_code || 'Unavailable'}</dd></dl>
        </main>
    );
}
