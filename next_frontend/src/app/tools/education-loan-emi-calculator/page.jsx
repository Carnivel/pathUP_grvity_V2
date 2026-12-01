"use client";
import React from 'react';
import ToolShell from '../../../components/ToolShell';
import LoanEMICalculator from '../../../components/LoanEMICalculator';

export default function EducationLoanEMIPage() {
    return (
        <ToolShell
            title="Education Loan EMI Calculator"
            subtitle="Plan your Indian college financing by estimating monthly EMI, total interest, and total repayment across loan tenures."
            badge="Student Finance Planner"
            currentPath="/tools/education-loan-emi-calculator"
            mathSteps={[
                'Principal P = Total Course Fee × (1 − Down Payment % / 100)',
                'Monthly Interest Rate r = Annual Interest Rate / 12 / 100',
                'EMI = P × r × (1 + r)^n / ((1 + r)^n − 1), where n = Tenure Years × 12',
            ]}
            faqs={[
                {
                    q: 'What interest rates do Indian banks charge for education loans?',
                    a: 'Public and private sector Indian banks generally offer education loans between 8.5% and 12.5% p.a., with subsidized rates available under Vidya Lakshmi / Central Sector Interest Subsidy schemes.',
                },
            ]}
        >
            <LoanEMICalculator defaultFee={600000} />
        </ToolShell>
    );
}
