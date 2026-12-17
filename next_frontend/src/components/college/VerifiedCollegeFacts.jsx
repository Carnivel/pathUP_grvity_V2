import Link from 'next/link';
import { formatFee } from '../FeeScopeSelect';

function Empty() {
    return <p role="status">Verified information is unavailable for this section.</p>;
}

function Sources({ sources }) {
    if (!sources?.length) return null;
    return (
        <section>
            <h3>Approved sources</h3>
            <ul>{sources.map((row, index) => (
                <li key={`${row.url}-${index}`}>
                    <a href={row.url} target="_blank" rel="noopener noreferrer">{row.section || 'Source document'}</a>
                    {row.page ? ` · Page ${row.page}` : ''}
                    {row.table ? ` · ${row.table}` : ''}
                </li>
            ))}</ul>
        </section>
    );
}

export default function VerifiedCollegeFacts({ college, tab }) {
    const identityVerified = Boolean(college.identity_verified);
    const collegeLastVerified = college.last_verified_at
        ? new Date(college.last_verified_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })
        : null;

    if (tab === 'sources') {
        return (
            <div className="space-y-3">
                <p className="text-xs text-slate-600">
                    {identityVerified ? 'Identity verified' : 'Institution identity not independently verified'}
                    {collegeLastVerified ? ` · Last verified on ${collegeLastVerified}` : ''}
                </p>
                {college.sources?.length ? <Sources sources={college.sources} /> : <Empty />}
            </div>
        );
    }
    if (tab === 'courses') {
        if (!college.courses?.length) return <Empty />;
        return <div className="space-y-4">
            <p className="text-xs text-slate-600">
                {identityVerified ? 'Identity verified' : 'Institution identity not independently verified'}
                {collegeLastVerified ? ` · Last verified on ${collegeLastVerified}` : ''}
            </p>
            {college.courses.map(item => (
            <section key={item.id} className="compact-course-card rounded-lg border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold"><Link href={item.course.canonical_path}>{item.title}</Link></h3>
                    {item.course_verification?.is_verified && (
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-medium text-emerald-800">
                            Course verified
                        </span>
                    )}
                </div>
                <p>{item.mode?.replaceAll('_', ' ')}{item.duration_months ? ` · ${item.duration_months} months` : ''}</p>
                {(item.fee_schedules || []).length ? item.fee_schedules.map(schedule => {
                    const feeVerified = Boolean(schedule.is_verified);
                    const feeDate = schedule.last_verified_at
                        ? new Date(schedule.last_verified_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })
                        : null;
                    const label = schedule.verification_label || (
                        feeVerified
                            ? (schedule.academic_year ? `Fee verified for academic year ${schedule.academic_year}` : 'Fee verified')
                            : 'Reported fee — not independently verified'
                    );
                    return (
                        <section key={schedule.schedule} className="my-3 rounded-md border border-slate-200 bg-slate-50/50 p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h4 className="font-medium">{schedule.academic_year} · {schedule.audience} · {schedule.study_year_scope}</h4>
                                <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
                                    feeVerified
                                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                        : 'border-slate-300 bg-slate-100 text-slate-700'
                                }`}>
                                    {label}{feeDate ? ` · Last verified on ${feeDate}` : ''}
                                </span>
                            </div>
                            <ul className="mt-2">{schedule.components.map(component => (
                                <li key={`${component.component_code}-${component.variant_code}-${component.billing_unit}`}>
                                    {component.component_code.replaceAll('_', ' ')} · {component.billing_unit.replaceAll('_', ' ')} ·
                                    {' '}{formatFee(component.amount, schedule.currency)}
                                </li>
                            ))}</ul>
                        </section>
                    );
                }) : <p>Fee information unavailable.</p>}
                <Sources sources={item.sources} />
            </section>
        ))}</div>;
    }
    if (tab === 'placements') {
        const rows = [...(college.placements || []), ...college.courses.flatMap(item => item.placements || [])];
        if (!rows.length) return <Empty />;
        return <div className="space-y-3">{rows.map((cohort, index) => (
            <section key={index}>
                <h3>{cohort.academic_year} · {cohort.cohort_code} · {cohort.reporting_basis}</h3>
                <ul>{cohort.metrics.map((metric, i) => (
                    <li key={i}>{metric.metric_code.replaceAll('_', ' ')} · {metric.population_code} · {
                        metric.unit === 'currency' ? formatFee(metric.value, metric.currency) :
                            `${metric.value}${metric.unit === 'percent' ? '%' : ''}`
                    }</li>
                ))}</ul>
            </section>
        ))}</div>;
    }
    if (tab === 'scholarships') {
        if (!college.scholarships?.length) return <Empty />;
        return <ul>{college.scholarships.map((item, index) => (
            <li key={index}>{item.name} · {item.benefit_kind}{item.amount != null && item.currency ? ` · ${formatFee(item.amount, item.currency)}` : ''}</li>
        ))}</ul>;
    }
    const scopes = college.courses.flatMap(item => item.admission_scopes.map(scope => ({ ...scope, title: item.title })));
    if (!scopes.length) return <Empty />;
    return <div className="space-y-3">{scopes.map(scope => (
        <section key={scope.id}>
            <h3>{scope.title}</h3>
            <p>{[scope.academic_year, scope.authority, scope.quota, scope.category, scope.seat_pool].filter(Boolean).join(' · ')}</p>
            {tab === 'cutoffs' ? <ul>{scope.cutoffs.map((row, index) => (
                <li key={index}>{row.rank_list} · {row.round} · {row.opening_rank ?? 'Unavailable'}–{row.closing_rank ?? 'Unavailable'}</li>
            ))}</ul> : <>
                <ul>{scope.intake.map((row, index) => <li key={index}>{row.intake_type} intake · {row.seats} seats</li>)}</ul>
                <ul>{scope.requirements.map((row, index) => <li key={index}>{row.source_text || row.requirement_code}</li>)}</ul>
            </>}
        </section>
    ))}</div>;
}
