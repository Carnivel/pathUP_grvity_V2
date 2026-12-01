import { courses } from '../data/coursesData';
import { examsData } from '../data/examsData';
import { careers } from '../data/careersData';
import { guidesData } from './data/guides';

/**
 * Shared India-only catalog metadata used by the Mega-Menu Navbar and Global Search Modal.
 */

export const INDIA_STREAMS = [
    { label: 'Engineering', slug: 'engineering', href: '/colleges?stream=Engineering' },
    { label: 'Medical & Health', slug: 'medical', href: '/colleges?stream=Medical' },
    { label: 'Management & MBA', slug: 'management', href: '/colleges?stream=Management' },
    { label: 'Law', slug: 'law', href: '/colleges?stream=Law' },
    { label: 'Computer Applications', slug: 'computer', href: '/colleges?stream=Computer' },
    { label: 'Design & Arts', slug: 'design', href: '/colleges?stream=Design' },
    { label: 'Commerce & Finance', slug: 'commerce', href: '/colleges?stream=Commerce' },
    { label: 'Science', slug: 'science', href: '/colleges?stream=Science' },
];

export const POPULAR_INDIAN_CITIES = [
    'Bangalore', 'Pune', 'Delhi', 'Mumbai', 'Chennai', 'Hyderabad', 'Kochi', 'Kolkata',
];

export const POPULAR_INDIAN_STATES = [
    'Kerala', 'Karnataka', 'Tamil Nadu', 'Maharashtra', 'Delhi', 'Uttar Pradesh',
];

export const STUDENT_TOOLS_CATALOG = [
    {
        id: 'tool-attendance',
        title: 'Attendance 75% Calculator',
        subtitle: 'Check classes needed to reach 75% or safe skips left',
        category: 'Tools',
        href: '/tools/attendance-percentage-calculator',
        keywords: 'attendance percentage 75 bunk classes eligibility calculator',
        meta: 'Instant Student Tool',
    },
    {
        id: 'tool-cgpa',
        title: 'CGPA to Percentage Calculator',
        subtitle: 'Convert CGPA/SGPA using CBSE, VTU, Anna, KTU, Mumbai & DU formulas',
        category: 'Tools',
        href: '/tools/cgpa-to-percentage-calculator',
        keywords: 'cgpa sgpa percentage marks converter cbse vtu anna ktu mumbai du',
        meta: '26+ Indian Formulas',
    },
    {
        id: 'tool-percentile-rank',
        title: 'Percentile to Rank Estimator',
        subtitle: 'Estimate AIR / state rank from JEE Main, NEET UG & CAT percentiles',
        category: 'Tools',
        href: '/tools/percentile-rank-calculator',
        keywords: 'percentile rank estimator jee main neet cat score',
        meta: 'Exam Utility',
    },
    {
        id: 'tool-emi',
        title: 'Education Loan EMI Calculator',
        subtitle: 'Calculate monthly EMI, total interest & repayment schedule',
        category: 'Tools',
        href: '/tools/education-loan-emi-calculator',
        keywords: 'education loan emi interest down payment finance fee',
        meta: 'Finance Planner',
    },
    {
        id: 'tool-timetable',
        title: 'Study Timetable Generator',
        subtitle: 'Build a structured weekly exam prep schedule',
        category: 'Tools',
        href: '/tools/study-timetable-generator',
        keywords: 'study timetable schedule planner jee neet board prep',
        meta: 'Study Planner',
    },
    {
        id: 'tool-scholarship',
        title: 'Scholarship Eligibility Checker',
        subtitle: 'Match Indian central & state scholarships by category and income',
        category: 'Tools',
        href: '/scholarships',
        keywords: 'scholarship eligibility merit central state nsp',
        meta: 'Financial Aid',
    },
];

export const PLATFORM_PAGES_CATALOG = [
    {
        id: 'page-predictor',
        title: 'College Cutoff & Rank Predictor',
        subtitle: 'Safe, Moderate & Ambitious Indian college matches by rank & category',
        category: 'Predictor',
        href: '/predictor',
        keywords: 'predictor cutoff rank josaa keam kcet neet jee main advanced',
        meta: 'India Cutoffs',
    },
    {
        id: 'page-fee-atlas',
        title: 'India Fee Atlas',
        subtitle: 'Explore Indian colleges by annual & total course tuition budget',
        category: 'Colleges',
        href: '/fee-atlas',
        keywords: 'fee atlas budget tuition cheap affordable state median btech mba mbbs',
        meta: 'Budget Explorer',
    },
    {
        id: 'page-colleges',
        title: 'All Indian Colleges Directory',
        subtitle: 'Browse & filter colleges across Indian states, cities, streams & fees',
        category: 'Colleges',
        href: '/colleges',
        keywords: 'colleges finder directory india state city stream',
        meta: 'Directory',
    },
];

function buildLocalSearchItems() {
    const courseItems = (courses || []).slice(0, 60).map((c) => ({
        id: `course-${c.id}`,
        title: c.name,
        subtitle: `${c.degree || ''} · ${c.duration || ''} · ${c.avgFees || 'Fee varies'}`.replace(/^\s*·\s*|\s*·\s*$/g, ''),
        category: 'Courses',
        href: `/courses`,
        keywords: `${c.name} ${c.stream || ''} ${c.degree || ''}`,
        meta: c.stream ? c.stream.toUpperCase() : 'Course',
    }));

    const examItems = (examsData || [])
        .filter((e) => e.category !== 'study_abroad')
        .map((e) => ({
            id: `exam-${e.id}`,
            title: e.name,
            subtitle: `${e.conductedBy || ''} · ${e.level || 'India'} · ${e.date || ''}`,
            category: 'Exams',
            href: `/exams`,
            keywords: `${e.name} ${e.conductedBy || ''} ${e.category || ''}`,
            meta: e.level || 'Entrance Exam',
        }));

    const careerItems = (careers || []).slice(0, 40).map((cr) => ({
        id: `career-${cr.id}`,
        title: cr.title,
        subtitle: `${cr.avgSalary || ''} · Growth: ${cr.growth || 'High'}`,
        category: 'Guides',
        href: `/careers`,
        keywords: `${cr.title} ${cr.category || ''} ${cr.education || ''}`,
        meta: 'Career Path',
    }));

    const guideItems = (guidesData || []).map((g) => ({
        id: `guide-${g.slug}`,
        title: g.title,
        subtitle: g.description,
        category: 'Guides',
        href: `/guides/${g.slug}`,
        keywords: `${g.title} ${g.category || ''} ${g.description || ''}`,
        meta: g.readingTime || 'Guide',
    }));

    return [
        ...PLATFORM_PAGES_CATALOG,
        ...STUDENT_TOOLS_CATALOG,
        ...examItems,
        ...courseItems,
        ...guideItems,
        ...careerItems,
    ];
}

let _cachedLocalItems = null;

export function getLocalSearchItems() {
    if (!_cachedLocalItems) {
        _cachedLocalItems = buildLocalSearchItems();
    }
    return _cachedLocalItems;
}

export function filterLocalSearchItems(query) {
    const q = (query || '').trim().toLowerCase();
    const items = getLocalSearchItems();
    if (!q) {
        return items.slice(0, 18);
    }
    const terms = q.split(/\s+/).filter(Boolean);
    return items.filter((item) => {
        const haystack = `${item.title} ${item.subtitle || ''} ${item.keywords || ''} ${item.category}`.toLowerCase();
        return terms.every((t) => haystack.includes(t));
    });
}
