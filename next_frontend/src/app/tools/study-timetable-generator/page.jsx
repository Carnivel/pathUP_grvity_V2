"use client";
import React, { useState, useMemo } from 'react';
import { Printer } from 'lucide-react';
import ToolShell from '../../../components/ToolShell';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function StudyTimetablePage() {
    const [subjectsRaw, setSubjectsRaw] = useState('Physics, Chemistry, Mathematics, Revision & Mock Tests');
    const [hoursPerDay, setHoursPerDay] = useState(6);
    const [startHour, setStartHour] = useState(7);

    const schedule = useMemo(() => {
        const subjects = subjectsRaw.split(',').map((s) => s.trim()).filter(Boolean);
        const list = subjects.length ? subjects : ['Core Subject 1', 'Core Subject 2'];
        const totalHours = Math.min(14, Math.max(2, Number(hoursPerDay) || 6));
        const slotsPerDay = Math.max(2, Math.min(6, Math.round(totalHours / 1.5)));

        return DAYS.map((day, dIdx) => {
            const blocks = [];
            let curMin = (Number(startHour) || 7) * 60;
            for (let s = 0; s < slotsPerDay; s++) {
                const subj = list[(dIdx + s) % list.length];
                const startStr = `${String(Math.floor(curMin / 60) % 24).padStart(2, '0')}:${String(curMin % 60).padStart(2, '0')}`;
                const endMin = curMin + 75;
                const endStr = `${String(Math.floor(endMin / 60) % 24).padStart(2, '0')}:${String(endMin % 60).padStart(2, '0')}`;
                blocks.push({ time: `${startStr} – ${endStr}`, subject: subj });
                curMin = endMin + 15; // 15-min break
            }
            return { day, blocks };
        });
    }, [subjectsRaw, hoursPerDay, startHour]);

    return (
        <ToolShell
            title="Study Timetable Generator"
            subtitle="Generate a balanced weekly exam prep timetable with automatic subject rotation and short breaks."
            badge="Exam Prep Planner"
            currentPath="/tools/study-timetable-generator"
            faqs={[
                {
                    q: 'Why does the generator rotate subjects each day?',
                    a: 'Interleaved practice across subjects improves long-term retention compared to cramming a single subject all day.',
                },
            ]}
        >
            <div className="tool-card-surface">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                    <div style={{ gridColumn: '1 / -1' }}>
                        <label htmlFor="tt-subj" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                            Subjects (comma-separated)
                        </label>
                        <input
                            id="tt-subj"
                            type="text"
                            value={subjectsRaw}
                            onChange={(e) => setSubjectsRaw(e.target.value)}
                            style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg)' }}
                        />
                    </div>
                    <div>
                        <label htmlFor="tt-hrs" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                            Daily Study Hours
                        </label>
                        <input
                            id="tt-hrs"
                            type="number"
                            min={2}
                            max={14}
                            value={hoursPerDay}
                            onChange={(e) => setHoursPerDay(e.target.value)}
                            style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg)' }}
                        />
                    </div>
                    <div>
                        <label htmlFor="tt-start" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                            Start Hour (24h)
                        </label>
                        <input
                            id="tt-start"
                            type="number"
                            min={4}
                            max={20}
                            value={startHour}
                            onChange={(e) => setStartHour(e.target.value)}
                            style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid var(--color-border)', background: 'var(--color-bg)' }}
                        />
                    </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Weekly Study Schedule (75-min blocks + 15-min breaks)</h3>
                    <button
                        type="button"
                        onClick={() => window.print()}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.9rem', borderRadius: '8px', border: '1px solid var(--color-border)', fontWeight: 600, fontSize: '0.84rem' }}
                    >
                        <Printer size={15} /> Print
                    </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '0.85rem' }}>
                    {schedule.map((row) => (
                        <div key={row.day} style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: '10px', padding: '0.9rem' }}>
                            <strong style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--color-primary)' }}>{row.day}</strong>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                {row.blocks.map((b, i) => (
                                    <div key={i} style={{ fontSize: '0.82rem', background: '#fff', padding: '0.45rem 0.6rem', borderRadius: '6px', border: '1px solid var(--color-border)' }}>
                                        <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>{b.time}</span>
                                        <strong style={{ color: 'var(--color-text-primary)' }}>{b.subject}</strong>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </ToolShell>
    );
}
