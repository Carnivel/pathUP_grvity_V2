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
    if (tab === 'sources') {
        return college.sources.length ? <Sources sources={college.sources} /> : <Empty />;
    }
    if (tab === 'courses') {
        if (!college.courses?.length) return <Empty />;
        return <div className="space-y-4">{college.courses.map(item => (
            <section key={item.id} className="compact-course-card rounded-lg border p-4">
                <h3 className="font-semibold"><Link href={item.course.canonical_path}>{item.title}</Link></h3>
                <p>{item.mode?.replaceAll('_', ' ')}{item.duration_months ? ` · ${item.duration_months} months` : ''}</p>
                {(item.fee_schedules || []).length ? item.fee_schedules.map(schedule => (
                    <section key={schedule.schedule} className="my-3">
                        <h4>{schedule.academic_year} · {schedule.audience} · {schedule.study_year_scope}</h4>
                        <ul>{schedule.components.map(component => (
                            <li key={`${component.component_code}-${component.variant_code}-${component.billing_unit}`}>
                                {component.component_code.replaceAll('_', ' ')} · {component.billing_unit.replaceAll('_', ' ')} ·
                                {' '}{formatFee(component.amount, schedule.currency)}
                            </li>
                        ))}</ul>
                    </section>
                )) : <p>Verified fees unavailable.</p>}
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
