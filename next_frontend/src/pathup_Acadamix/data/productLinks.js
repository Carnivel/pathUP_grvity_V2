/**
 * PathUp Acadamix — Product Dropdown Links
 * Used by AcadamixNavbar for the Products mega-dropdown.
 */

import {
    CheckCircle2, Users, Calendar, IndianRupee, Download, Bell
} from 'lucide-react';

const PRODUCT_LINKS = [
    { label: 'Attendance System', desc: 'Period-wise marking & 75% tracking', href: '/campus', icon: CheckCircle2 },
    { label: 'Batch Management', desc: 'Departments, semesters & rosters', href: '/solutions#modules', icon: Users },
    { label: 'Timetable & Exams', desc: 'Faculty periods & exam schedules', href: '/solutions#modules', icon: Calendar },
    { label: 'Fee Tracking', desc: 'Installments, receipts & balances', href: '/solutions#modules', icon: IndianRupee },
    { label: 'CSV Exports', desc: 'Audit-ready attendance registers', href: '/campus', icon: Download },
    { label: 'Shortage Alerts', desc: 'Early warning notifications', href: '/solutions#modules', icon: Bell },
];

export default PRODUCT_LINKS;
