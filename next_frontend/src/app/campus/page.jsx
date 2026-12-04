"use client";
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
    CheckCircle2, XCircle, Clock, Download, Users, AlertTriangle,
    Save, ArrowLeft, Calendar, BookOpen
} from 'lucide-react';
import { getCampusOverview, markCampusAttendance } from '../../lib/api';
import { CORE_V2_PREVIEW } from '../../lib/catalogMode';
import { studioApi } from '../../lib/studioApi';
import PageTransition from '../../components/PageTransition';
import { DEMO_BATCHES, DEMO_ROSTER, DEMO_SUBJECTS, PERIOD_LABELS } from '../../pathup_Acadamix';
import './CampusPortal.css';

const INITIAL_DEMO_ROSTER = DEMO_ROSTER;

function enrichStats(list, threshold = 75) {
    return list.map((s) => {
        const total = s.total_sessions || (s.present + s.late + s.absent);
        const attended = s.present + s.late;
        const pct = total > 0 ? Number(((attended / total) * 100).toFixed(2)) : 100;
        return {
            ...s,
            total_sessions: total,
            attendance_pct: pct,
            below_threshold: total > 0 && pct < threshold,
        };
    });
}

export default function CampusPortalPage() {
    const [batches, setBatches] = useState(CORE_V2_PREVIEW ? [] : DEMO_BATCHES);
    const [activeBatchId, setActiveBatchId] = useState(CORE_V2_PREVIEW ? null : 1);
    const [rosterMap, setRosterMap] = useState(CORE_V2_PREVIEW ? {} : INITIAL_DEMO_ROSTER);
    const [isLiveBackend, setIsLiveBackend] = useState(false);

    const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().slice(0, 10));
    const [subjectName, setSubjectName] = useState('Data Structures & Algorithms');
    const [periodLabel, setPeriodLabel] = useState('Period 1');

    // Per-student status for the current marking session
    const [marking, setMarking] = useState({});
    const [sessionsLog, setSessionsLog] = useState([]);
    const [saveMessage, setSaveMessage] = useState('');

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                const query = activeBatchId ? `batch_id=${activeBatchId}` : '';
                const res = await (CORE_V2_PREVIEW ? studioApi.campusOverview(query) : getCampusOverview(query));
                if (!cancelled && res && !res._offline && !res._error && res.batches?.length > 0) {
                    setIsLiveBackend(true);
                    setBatches(res.batches);
                    const bId = res.active_batch?.id || activeBatchId;
                    setActiveBatchId(bId);
                    setRosterMap((prev) => ({ ...prev, [bId]: res.summary?.roster || [] }));
                    setSessionsLog(res.recent_sessions || []);
                }
            } catch (error) {
                if (CORE_V2_PREVIEW && !cancelled) setSaveMessage(error.message);
            }
        };
        load();
        return () => { cancelled = true; };
    }, [activeBatchId]);

    const currentRoster = useMemo(
        () => enrichStats(rosterMap[activeBatchId] || []),
        [rosterMap, activeBatchId]
    );

    // Initialize marking statuses to Present whenever roster changes
    useEffect(() => {
        const next = {};
        for (const s of currentRoster) {
            next[s.id] = 'Present';
        }
        setMarking(next);
    }, [activeBatchId, currentRoster.length]);

    const setAllStatus = (statusVal) => {
        const next = {};
        for (const s of currentRoster) next[s.id] = statusVal;
        setMarking(next);
    };

    const shortageCount = currentRoster.filter((s) => s.below_threshold).length;

    const handleSaveSession = async (e) => {
        e.preventDefault();
        if (!subjectName.trim() || currentRoster.length === 0) return;

        const recordsPayload = currentRoster.map((s) => ({
            student_id: s.id,
            status: marking[s.id] || 'Present',
        }));

        if (isLiveBackend) {
            try {
                const res = await (CORE_V2_PREVIEW ? studioApi.markCampus : markCampusAttendance)({
                    batch_id: activeBatchId,
                    date: sessionDate,
                    subject_name: subjectName.trim(),
                    period_label: periodLabel.trim() || 'Period 1',
                    records: recordsPayload,
                });
                setRosterMap((prev) => ({ ...prev, [activeBatchId]: res.summary.roster }));
                setSessionsLog((prev) => [res.session, ...prev.slice(0, 9)]);
                setSaveMessage('Attendance session saved to database.');
                setTimeout(() => setSaveMessage(''), 3500);
                return;
            } catch (error) {
                if (CORE_V2_PREVIEW) {
                    setSaveMessage(error.message);
                    return;
                }
            }
        }

        // Instant interactive local update when in demo mode
        setRosterMap((prev) => {
            const updated = (prev[activeBatchId] || []).map((s) => {
                const st = marking[s.id] || 'Present';
                return {
                    ...s,
                    present: s.present + (st === 'Present' ? 1 : 0),
                    late: s.late + (st === 'Late' ? 1 : 0),
                    absent: s.absent + (st === 'Absent' ? 1 : 0),
                    total_sessions: (s.total_sessions || 0) + 1,
                };
            });
            return { ...prev, [activeBatchId]: updated };
        });

        const presentCount = recordsPayload.filter((r) => r.status === 'Present').length;
        const absentCount = recordsPayload.filter((r) => r.status === 'Absent').length;
        const lateCount = recordsPayload.filter((r) => r.status === 'Late').length;
        setSessionsLog((prev) => [
            {
                id: Date.now(),
                date: sessionDate,
                subject_name: subjectName.trim(),
                period_label: periodLabel.trim() || 'Period 1',
                present_count: presentCount,
                absent_count: absentCount,
                late_count: lateCount,
            },
            ...prev.slice(0, 9),
        ]);
        setSaveMessage('Attendance session recorded & 75% eligibility updated.');
        setTimeout(() => setSaveMessage(''), 3500);
    };

    const handleExportCSV = () => {
        if (CORE_V2_PREVIEW) {
            if (isLiveBackend && activeBatchId) window.location.assign(`/api/campus/attendance/export/?batch_id=${activeBatchId}`);
            return;
        }
        const headers = ['Roll Number', 'Student Name', 'Present', 'Late', 'Absent', 'Total Sessions', 'Attendance %', 'Eligibility'];
        const rows = currentRoster.map((r) => [
            r.roll_number,
            `"${r.full_name}"`,
            r.present,
            r.late,
            r.absent,
            r.total_sessions,
            `${r.attendance_pct}%`,
            r.below_threshold ? 'Shortage (<75%)' : 'Eligible',
        ]);
        const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pathup-attendance-batch-${activeBatchId}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <PageTransition>
            <div className="campus-page">
                <section className="campus-header">
                    <div className="container">
                        <Link href="/solutions" className="campus-back">
                            <ArrowLeft size={15} /> Back to PathUp Campus Overview
                        </Link>
                        <div className="campus-header-row">
                            <div>
                                <span className="campus-mode-pill">
                                    {isLiveBackend ? 'Connected to Campus API' : 'Interactive Campus Demo Workspace'}
                                </span>
                                <h1 className="text-gradient">Attendance Management Portal</h1>
                                <p>Mark period-wise student attendance, monitor 75% university eligibility, and export registers.</p>
                            </div>
                            <button type="button" className="campus-export-btn" onClick={handleExportCSV}>
                                <Download size={16} /> Export CSV Register
                            </button>
                        </div>

                        {/* KPI Strip */}
                        <div className="campus-kpi-grid">
                            <div className="campus-kpi-card">
                                <Users size={20} color="var(--color-primary)" />
                                <div>
                                    <span>Batch Students</span>
                                    <strong>{currentRoster.length}</strong>
                                </div>
                            </div>
                            <div className="campus-kpi-card">
                                <AlertTriangle size={20} color={shortageCount > 0 ? '#E11D48' : '#059669'} />
                                <div>
                                    <span>Shortage Alerts (&lt;75%)</span>
                                    <strong>{shortageCount}</strong>
                                </div>
                            </div>
                            <div className="campus-kpi-card">
                                <BookOpen size={20} color="var(--color-secondary)" />
                                <div>
                                    <span>Sessions Logged</span>
                                    <strong>{sessionsLog.length}</strong>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="container campus-workspace">
                    {/* Left: Marking Sheet */}
                    <form className="campus-card" onSubmit={handleSaveSession}>
                        <div className="campus-card-head">
                            <h2>Mark Attendance Session</h2>
                            <div className="campus-quick-marks">
                                <button type="button" onClick={() => setAllStatus('Present')}>Mark All Present</button>
                                <button type="button" onClick={() => setAllStatus('Absent')}>Mark All Absent</button>
                            </div>
                        </div>

                        <div className="campus-session-inputs">
                            <div>
                                <label htmlFor="camp-batch">Academic Batch</label>
                                <select
                                    id="camp-batch"
                                    value={activeBatchId}
                                    onChange={(e) => setActiveBatchId(Number(e.target.value))}
                                >
                                    {batches.map((b) => (
                                        <option key={b.id} value={b.id}>{b.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="camp-date">Date</label>
                                <input
                                    id="camp-date"
                                    type="date"
                                    value={sessionDate}
                                    onChange={(e) => setSessionDate(e.target.value)}
                                />
                            </div>
                            <div>
                                <label htmlFor="camp-subj">Subject</label>
                                <input
                                    id="camp-subj"
                                    type="text"
                                    list="camp-subj-list"
                                    required
                                    value={subjectName}
                                    onChange={(e) => setSubjectName(e.target.value)}
                                />
                                <datalist id="camp-subj-list">
                                    {(DEMO_SUBJECTS[activeBatchId] || DEMO_SUBJECTS[1]).map((subj) => (
                                        <option key={subj} value={subj} />
                                    ))}
                                </datalist>
                            </div>
                            <div>
                                <label htmlFor="camp-period">Period / Slot</label>
                                <input
                                    id="camp-period"
                                    type="text"
                                    list="camp-period-list"
                                    value={periodLabel}
                                    onChange={(e) => setPeriodLabel(e.target.value)}
                                />
                                <datalist id="camp-period-list">
                                    {PERIOD_LABELS.map((p) => (
                                        <option key={p} value={p} />
                                    ))}
                                </datalist>
                            </div>
                        </div>

                        <div className="campus-roster-table-wrap">
                            <table className="campus-table">
                                <thead>
                                    <tr>
                                        <th>Roll No</th>
                                        <th>Student</th>
                                        <th>Current %</th>
                                        <th>Mark Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentRoster.map((stu) => {
                                        const st = marking[stu.id] || 'Present';
                                        return (
                                            <tr key={stu.id}>
                                                <td><strong>{stu.roll_number}</strong></td>
                                                <td>{stu.full_name}</td>
                                                <td>
                                                    <span className={`pct-badge ${stu.below_threshold ? 'warn' : 'ok'}`}>
                                                        {stu.attendance_pct}%
                                                    </span>
                                                </td>
                                                <td>
                                                    <div className="status-toggle-group">
                                                        {['Present', 'Absent', 'Late'].map((opt) => (
                                                            <button
                                                                key={opt}
                                                                type="button"
                                                                className={`st-btn ${opt.toLowerCase()} ${st === opt ? 'active' : ''}`}
                                                                onClick={() => setMarking((prev) => ({ ...prev, [stu.id]: opt }))}
                                                            >
                                                                {opt === 'Present' && <CheckCircle2 size={13} />}
                                                                {opt === 'Absent' && <XCircle size={13} />}
                                                                {opt === 'Late' && <Clock size={13} />}
                                                                <span>{opt}</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <div className="campus-save-bar">
                            {saveMessage && <span className="campus-save-msg">{saveMessage}</span>}
                            <button type="submit" className="campus-save-btn">
                                <Save size={16} /> Save Session
                            </button>
                        </div>
                    </form>

                    {/* Right: Eligibility & Recent Sessions */}
                    <div className="campus-side-col">
                        <div className="campus-card">
                            <h3>75% Eligibility Tracker</h3>
                            <div className="campus-elig-list">
                                {currentRoster.map((s) => (
                                    <div key={s.id} className="campus-elig-row">
                                        <div>
                                            <strong>{s.full_name}</strong>
                                            <small>{s.roll_number} · {s.present + s.late}/{s.total_sessions} classes</small>
                                        </div>
                                        <span className={`pct-badge ${s.below_threshold ? 'warn' : 'ok'}`}>
                                            {s.below_threshold ? `Shortage (${s.attendance_pct}%)` : `Eligible (${s.attendance_pct}%)`}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {sessionsLog.length > 0 && (
                            <div className="campus-card">
                                <h3><Calendar size={16} /> Recent Sessions</h3>
                                <div className="campus-sessions-list">
                                    {sessionsLog.map((ses) => (
                                        <div key={ses.id} className="campus-session-item">
                                            <strong>{ses.subject_name} ({ses.period_label})</strong>
                                            <span>{ses.date} · P: {ses.present_count} / A: {ses.absent_count} / L: {ses.late_count}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </PageTransition>
    );
}
