'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchAPI } from '../lib/api';
import PageTransition from './PageTransition';
import { formatFee } from './FeeScopeSelect';

export default function VerifiedReferenceList({ kind, title }) {
    const [data, setData] = useState(null);
    useEffect(() => {
        let current = true;
        fetchAPI(`/v2/catalog/${kind}/`).then(result => {
            if (current) setData(result || { _error: true });
        });
        return () => { current = false; };
    }, [kind]);
    return (
        <PageTransition>
            <section className="container py-12">
                <h1>{title}</h1>
                {!data && <p role="status">Loading verified records…</p>}
                {data?._error && <p role="status">Verified records are temporarily unavailable.</p>}
                {data?.results?.length === 0 && !data._error && <p>No verified {kind} are available.</p>}
                <div className="grid gap-4 md:grid-cols-2">
                    {data?.results?.map(row => (
                        <section key={row.id} className="rounded-lg border p-4">
                            <h2>{kind === 'exams' ? <Link href={`/exams/${row.id}`}>{row.name}</Link> : row.name}</h2>
                            <p>{row.authority || row.provider}</p>
                            {row.windows?.map((window, index) => <div key={index}>
                                <span>{window.academic_year} · {window.benefit_kind === 'percent' ? `${window.percentage}%`
                                    : formatFee(window.amount, window.currency || 'INR')}</span>
                                {window.application_url && <a href={window.application_url}> Official application</a>}
                            </div>)}
                            {row.official_url && <a href={row.official_url}>Official information</a>}
                        </section>
                    ))}
                </div>
            </section>
        </PageTransition>
    );
}
