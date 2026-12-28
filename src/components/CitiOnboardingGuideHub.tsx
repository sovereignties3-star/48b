import React, { useState } from 'react';
import { BookOpen, CheckCircle2, ChevronDown, ChevronUp, Shield, Sparkles, Terminal, Building2, Layers, ArrowRight } from 'lucide-react';

interface OnboardingSection {
  title: string;
  category: string;
  description: string;
  detailedSteps: {
    title: string;
    summary: string;
    technicalDetails: string;
    deliverables: string[];
    complianceNotes: string;
  }[];
}

const onboardingSections: OnboardingSection[] = [
  {
    title: 'Non-Disclosure Agreement',
    category: 'Phase 1: Legal & Initiation',
    description: 'Initial partnership discussions, exploratory demos, NDA execution, and sandbox access provisioning.',
    detailedSteps: [
      {
        title: 'Introductory Partner Discussions and Decision on Next Steps',
        summary: 'We talk with you about ways we might be able to partner, including reviewing any demos you have. We work together to determine right next steps.',
        technicalDetails: 'Initial technical scoping, API capability matching against GCB / PBWM open banking catalog, and high-level architecture review sessions with Citi Enterprise Architecture teams.',
        deliverables: ['Product Demo Deck', 'High-Level Architecture Overview', 'Partnership Opportunity Scorecard'],
        complianceNotes: 'Discussions governed by preliminary bilateral confidentiality obligations prior to formal NDA execution.'
      },
      {
        title: 'Non-Disclosure Draft',
        summary: 'Reach out to your key contact at Citi in order to initiate the NDA-drafting process through Citi Legal Counsel.',
        technicalDetails: 'Standard mutual non-disclosure agreement (MNDA) generation incorporating cross-border data transfer clauses and API sandbox IP protection terms.',
        deliverables: ['Draft MNDA Agreement', 'Corporate Entity Verification Docs', 'Authorized Signatory Registry'],
        complianceNotes: 'Mandatory prior to exposing any sandbox endpoints or API schemas.'
      },
      {
        title: 'Non-Disclosure Executed',
        summary: 'Sign an NDA with Citi in order to obtain access to the Partner Portal Sandbox and secure API credentials.',
        technicalDetails: 'Digital signature verification via DocuSign / SignWell integration, automated provisioning of tenant ID (`gsbprod_id`), and issuance of client credentials.',
        deliverables: ['Fully Executed MNDA PDF', 'Sandbox Tenant ID Provisioned', 'Welcome to Citi Developer Portal Packet'],
        complianceNotes: 'NDA execution is verified automatically by the Partner Portal before API token minting is permitted.'
      }
    ]
  },
  {
    title: 'Initiation & Exploration',
    category: 'Phase 2: Discovery & Scoping',
    description: 'Sandbox exploration, solution reviews, opportunity deep dives, and partnership agreement.',
    detailedSteps: [
      {
        title: 'Sandbox Exploration and Solution Review',
        summary: 'You are welcomed to our Partner Portal sandbox, where we provide you with a full set of APIs and dummy data available.',
        technicalDetails: 'Access to Apigee sandbox gateway (`https://sandbox.apihub.citi.com`), OAuth 2.0 client credentials grant testing, and FDX v6 account summary retrieval.',
        deliverables: ['Sandbox API Key Pair', 'Postman Collection v6', 'Mock Account Dataset (USD/AUD)'],
        complianceNotes: 'Sandbox data is strictly synthetic and anonymized under GDPR/CCPA guidelines.'
      },
      {
        title: 'Assess Partnership Opportunity',
        summary: 'We conduct an opportunity deep dive, including use cases, strategic analysis, market opportunity, high-level API requirements, estimates, and budget.',
        technicalDetails: 'Detailed analysis of API throughput (TPS), latency benchmarks, peak concurrency requirements, and regional data residency (NAM/EMEA/APAC).',
        deliverables: ['Opportunity Deep Dive Report', 'TPS & Throughput Sizing Model', 'Commercial Business Case'],
        complianceNotes: 'Business review involves regional GCB product managers and risk officers.'
      },
      {
        title: 'Partnership Next Steps',
        summary: 'Based on the deep dive, we work with you to agree on whether and how to move forward. If we decide to partner, we sign a Letter of Intent (LOI).',
        technicalDetails: 'Executive sign-off, LOI execution, steering committee formation, and milestone schedule drafting.',
        deliverables: ['Executed Letter of Intent', 'Joint Steering Committee Charter', 'Project Master Schedule'],
        complianceNotes: 'LOI establishes binding framework for joint development and non-exclusive collaboration.'
      }
    ]
  },
  {
    title: 'Risk & Contracting',
    category: 'Phase 3: Governance & Legal',
    description: 'Internal risk assessments, TP-RAP, CASP, information security reviews, and contract execution.',
    detailedSteps: [
      {
        title: 'Fulfill Internal Assessment Protocols',
        summary: 'We work with you to fulfill both teams relevant risk assessments, rules, and guidelines including TP-RAP, CASP, and InfoSec.',
        technicalDetails: 'Comprehensive vendor risk questionnaire (SIG Lite / Full), SOC 2 Type II audit report submission, penetration test results, and Disaster Recovery validation.',
        deliverables: ['SIG Questionnaire Response', 'SOC 2 Type II Attestation', 'Penetration Test Summary', 'InfoSec Architectural Review'],
        complianceNotes: 'Mandatory for all third-party vendors accessing core Citi banking infrastructure or customer data.'
      },
      {
        title: 'Agree to Terms and Execute Contract',
        summary: 'We collaboratively draft and agree upon contract terms, including business, legal & risk, continuity, and technology.',
        technicalDetails: 'Master Services Agreement (MSA), Service Level Agreements (SLAs) with 99.99% uptime commitments, indemnification, and IP ownership clauses.',
        deliverables: ['Executed Master Services Agreement', 'Service Level Agreement (SLA) Exhibit', 'Data Processing Addendum (DPA)'],
        complianceNotes: 'Subject to Citi Global Sourcing and Legal Counsel review.'
      },
      {
        title: 'Partner Onboarding',
        summary: 'Once the contract is signed, we each initiate any required partner onboarding processes and provisioning steps.',
        technicalDetails: 'Production tenant creation in Apigee, certificate exchange for mutual TLS (mTLS), and webhook target URL configuration.',
        deliverables: ['Production Tenant Credentials', 'mTLS Client Certificate Bundle', 'Webhook Endpoint Verified'],
        complianceNotes: 'mTLS is strictly required for all production API calls.'
      }
    ]
  },
  {
    title: 'Planning & Design',
    category: 'Phase 4: Architecture & Design',
    description: 'Integration planning, user experience design, technical specifications, and governance approvals.',
    detailedSteps: [
      {
        title: 'Design Engagement/Integration Plan and Rollout Approach',
        summary: 'We align on partnership goals, activities, tasks, milestones, logistics, migration and go-live approach, and sprint planning.',
        technicalDetails: 'Agile sprint planning (2-week cadence), Jira/Confluence workspace setup, CI/CD pipeline integration, and migration dry-run schedules.',
        deliverables: ['Integration Master Plan', 'Migration & Rollout Strategy', 'Agile Sprint Board Setup'],
        complianceNotes: 'Governance approval required from Architecture Review Board (ARB).'
      },
      {
        title: 'Create Business, Experience, and Technical Requirements',
        summary: 'We develop user experience, journey maps, wireframes, screen flows, business requirements, and technical API specifications.',
        technicalDetails: 'Detailed API OpenAPI 3.0 specs, OAuth 2.0 / OpenID Connect redirect flow design, and error handling matrix (HTTP 400/403/503).',
        deliverables: ['UI/UX Wireframes & Flow Diagrams', 'OpenAPI 3.0 Specification Docs', 'Error Code Mapping Matrix'],
        complianceNotes: 'Must comply with ADA accessibility standards and Citi Brand Guidelines.'
      },
      {
        title: 'Approve Move from Design to Development',
        summary: 'If designing a bespoke solution, together we review final design, obtain sign-offs, and mobilize development team.',
        technicalDetails: 'Design Gate Review meeting, code repository initialization, and branch protection rules configuration.',
        deliverables: ['Design Gate Sign-Off Certificate', 'GitHub Enterprise Repository Access', 'Development Environment Handover'],
        complianceNotes: 'Formal sign-off required from both Citi Technical Product Manager and Partner CTO.'
      }
    ]
  },
  {
    title: 'Development & Testing',
    category: 'Phase 5: Build & Quality Assurance',
    description: 'Sandbox enablement, environment preparation, API building, and rigorous QA/UAT testing.',
    detailedSteps: [
      {
        title: 'Enable Partner Use of Sandbox',
        summary: 'We add your data to the Partner Portal Sandbox so that you can begin development using that tool.',
        technicalDetails: 'Tenant-specific sandbox data seeding, webhook event simulator configuration, and rate-limit tier elevation (up to 50 TPS in sandbox).',
        deliverables: ['Seeded Sandbox Environment', 'Webhook Simulator Dashboard', 'Sandbox Rate Limit Tier Upgrade'],
        complianceNotes: 'Sandbox environment isolated from production network.'
      },
      {
        title: 'Prepare Environments',
        summary: 'You prepare the PERF/PROD environment, while we prepare our lower environments (SIT/UAT).',
        technicalDetails: 'Network peering setup, firewall whitelisting of partner static egress IPs, and load balancer configuration.',
        deliverables: ['Network Peering Configuration', 'IP Whitelisting Confirmation', 'Lower Environment Readiness Report'],
        complianceNotes: 'Network security review by Citi Information Security Operations.'
      },
      {
        title: 'Build and Enhance API / Solution',
        summary: 'If the solution designed is bespoke/non-standard, we develop the API and underlying microservices.',
        technicalDetails: 'Microservice implementation using Node.js/TypeScript or Java/Spring Boot, secure credential vault storage, and logging ingestion.',
        deliverables: ['Production-Ready Microservice Code', 'Automated Unit Test Suites (>85% coverage)', 'Containerized Docker Images'],
        complianceNotes: 'Code scanning via SonarQube / Snyk for vulnerabilities prior to merge.'
      },
      {
        title: 'Conduct API / Solution Testing & Review',
        summary: 'We conduct a variety of tests, capture feedback, review and approve enhancements, and obtain sign-offs to go-live.',
        technicalDetails: 'Integration testing, User Acceptance Testing (UAT), Performance & Load testing (stress testing to 2x expected peak TPS), and security vulnerability scanning.',
        deliverables: ['UAT Sign-Off Report', 'Performance Load Test Report', 'Vulnerability Assessment Clearance'],
        complianceNotes: 'All critical/high security findings must be remediated prior to go-live approval.'
      }
    ]
  },
  {
    title: 'Launch Readiness',
    category: 'Phase 6: Operational Readiness',
    description: 'Change management, support planning, joint communications, and monitoring dashboard setup.',
    detailedSteps: [
      {
        title: 'Create and Mobilize Change Management and Support Plan',
        summary: 'We make sure everything is in order to manage transition with success, including knowledge resources, training materials, and support resources.',
        technicalDetails: 'Runbook creation, escalation matrix definition, PagerDuty integration, and support tier training (Tier 1 partner support, Tier 2/3 Citi engineering).',
        deliverables: ['Operational Runbook', 'Incident Escalation Matrix', 'Support Team Training Deck'],
        complianceNotes: 'Incident response SLAs defined (P1 incident response < 15 minutes).'
      },
      {
        title: 'Create Joint Communications Plan',
        summary: 'We may choose to work on a joint communications plan with our respective marketing and PR teams.',
        technicalDetails: 'PR cadence alignment, customer-facing FAQ drafting, and press release review by Citi Corporate Communications.',
        deliverables: ['Joint PR Announcement Draft', 'Customer FAQ Document', 'Internal Sales Enablement Brief'],
        complianceNotes: 'All public references to Citi partnership require prior written approval from Citi Brand & PR.'
      },
      {
        title: 'Set-Up Monitoring & Reporting Dashboards',
        summary: 'We set ourselves up for ongoing insights by jointly designing, building, and deploying KPI dashboards (strategic and operational).',
        technicalDetails: 'Dynatrace / New Relic APM dashboard integration, custom Grafana dashboards for transaction volume, error rates, and API latency percentiles (p95/p99).',
        deliverables: ['APM Monitoring Dashboards', 'Grafana KPI Dashboard', 'Automated Daily Health Reports'],
        complianceNotes: 'Real-time telemetry monitored 24/7 by Citi Network Operations Center (NOC).'
      }
    ]
  },
  {
    title: 'Go-Live',
    category: 'Phase 7: Production Deployment',
    description: 'Final governance approvals, production switchover, and live customer transactions.',
    detailedSteps: [
      {
        title: 'Obtain Final Go-Live Approvals',
        summary: 'We do one final check to ensure both teams have all relevant governance and readiness approvals necessary for go-live.',
        technicalDetails: 'Change Advisory Board (CAB) review meeting, final security sign-off, and executive readiness poll.',
        deliverables: ['CAB Change Ticket Approval', 'Executive Go-Live Sign-Off', 'Production Deployment Window Authorization'],
        complianceNotes: 'Mandatory final gate before DNS/routing switch.'
      },
      {
        title: 'Go-Live with Integration/Solution',
        summary: 'With approvals in hand, we check the solution, including any final testing, and go-live with real customers!',
        technicalDetails: 'Production traffic cutover, DNS routing update, canary deployment (10% -> 50% -> 100% traffic), and real-time transaction verification.',
        deliverables: ['Production Cutover Execution Report', 'Canary Health Metrics', 'Live Transaction Confirmation'],
        complianceNotes: 'Post-deployment war room active for 48 hours following go-live.'
      }
    ]
  },
  {
    title: 'Post-Integration Support & Platform Run Operations',
    category: 'Phase 8: Ongoing Run & Maintenance',
    description: 'Immediate post go-live stabilization, ongoing run operations, support, and continuous improvement.',
    detailedSteps: [
      {
        title: 'Provide Immediate Post Go-Live Support',
        summary: 'We are up-and-running! We work together to provide immediate post go-live support as we ensure that everything is working properly.',
        technicalDetails: '24/7 war room monitoring, rapid patch deployment pipeline, daily standups with partner engineering leads.',
        deliverables: ['Daily Post-Launch Health Brief', 'Rapid Bug Fix Hotfixes', 'Stabilization Audit Report'],
        complianceNotes: 'Hypercare period active for 14 calendar days post go-live.'
      },
      {
        title: 'Operate Platform and Provide Support on Ongoing Basis',
        summary: 'Once we confirm all is running smoothly, we transition to our ongoing support model, monitor and address issues, and report on KPIs.',
        technicalDetails: 'Monthly SLA reviews, quarterly business reviews (QBR), capacity planning adjustments, and security certificate rotation (annual).',
        deliverables: ['Monthly SLA Performance Report', 'Quarterly Business Review (QBR) Deck', 'Annual Certificate Renewal Plan'],
        complianceNotes: 'Ongoing compliance with FDX / Open Banking regulatory mandates and annual SOC 2 re-attestation.'
      }
    ]
  }
];

export const CitiOnboardingGuideHub: React.FC = () => {
  const [openSections, setOpenSections] = useState<Record<number, boolean>>({ 0: true });
  const [selectedRegion, setSelectedRegion] = useState<'NAM' | 'EMEA' | 'APAC' | 'LATAM'>('NAM');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const toggleSection = (idx: number) => {
    setOpenSections(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const expandAll = () => {
    const all: Record<number, boolean> = {};
    onboardingSections.forEach((_, i) => { all[i] = true; });
    setOpenSections(all);
  };

  const collapseAll = () => {
    setOpenSections({});
  };

  const filteredSections = onboardingSections.map(sec => ({
    ...sec,
    detailedSteps: sec.detailedSteps.filter(step => 
      step.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      step.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      step.technicalDetails.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })).filter(sec => sec.detailedSteps.length > 0 || sec.title.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-8 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <span className="px-3 py-1 rounded text-xs font-mono bg-blue-500/10 text-blue-400 border border-blue-500/30">
              Citibank Partner Onboarding & Integration Master Guide
            </span>
            <span className="px-3 py-1 rounded text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              Region: {selectedRegion}
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Citi Enterprise Partner Onboarding Playbook</h1>
          <p className="text-sm text-gray-400 max-w-3xl leading-relaxed">
            Comprehensive end-to-end framework governing partner onboarding, legal NDA execution, sandbox exploration, risk protocols, design alignment, development, testing, launch readiness, and ongoing operational run support.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
          <div className="flex bg-[#0d1117] border border-[#30363D] rounded-xl p-1">
            {(['NAM', 'EMEA', 'APAC', 'LATAM'] as const).map(reg => (
              <button
                key={reg}
                onClick={() => setSelectedRegion(reg)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  selectedRegion === reg ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                {reg}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={expandAll}
              className="px-3 py-2 bg-[#21262d] hover:bg-[#30363d] text-gray-300 text-xs font-medium rounded-xl border border-[#30363D] transition cursor-pointer"
            >
              Expand All
            </button>
            <button
              onClick={collapseAll}
              className="px-3 py-2 bg-[#21262d] hover:bg-[#30363d] text-gray-300 text-xs font-medium rounded-xl border border-[#30363D] transition cursor-pointer"
            >
              Collapse All
            </button>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search onboarding steps, technical deliverables, or compliance protocols..."
          className="w-full bg-[#161B22] border border-[#30363D] rounded-2xl px-5 py-3.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 shadow-inner"
        />
      </div>

      {/* Onboarding Sections Accordion */}
      <div className="space-y-6">
        {filteredSections.map((sec, idx) => {
          const isOpen = openSections[idx] !== false;
          return (
            <div key={idx} className="bg-[#161B22] border border-[#30363D] rounded-2xl shadow-xl overflow-hidden transition-all">
              {/* Section Header */}
              <div
                onClick={() => toggleSection(idx)}
                className="p-6 bg-[#161B22] hover:bg-[#1f242d] transition cursor-pointer flex items-center justify-between border-b border-[#30363D]"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/30">
                      {sec.category}
                    </span>
                    <span className="text-xs font-mono text-gray-400">{sec.detailedSteps.length} Steps</span>
                  </div>
                  <h2 className="text-lg font-bold text-white">{sec.title}</h2>
                  <p className="text-xs text-gray-400">{sec.description}</p>
                </div>
                <div className="p-2 rounded-xl bg-[#0d1117] text-gray-400 hover:text-white transition">
                  {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {/* Section Content */}
              {isOpen && (
                <div className="p-6 space-y-6 bg-[#0d1117]/50">
                  {sec.detailedSteps.map((step, sIdx) => (
                    <div key={sIdx} className="bg-[#161B22] border border-[#30363D] rounded-xl p-6 space-y-4 shadow-md">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                            Step {sIdx + 1}
                          </span>
                          <h3 className="text-sm font-bold text-white mt-1">{step.title}</h3>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        {/* Summary & Technical */}
                        <div className="space-y-3">
                          <div className="bg-[#0d1117] p-4 rounded-xl border border-[#30363D] space-y-1.5">
                            <h4 className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5 text-blue-400" /> Executive Summary
                            </h4>
                            <p className="text-xs text-gray-300 leading-relaxed">{step.summary}</p>
                          </div>

                          <div className="bg-[#0d1117] p-4 rounded-xl border border-[#30363D] space-y-1.5">
                            <h4 className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                              <Terminal className="w-3.5 h-3.5 text-indigo-400" /> Technical Implementation & Architecture
                            </h4>
                            <p className="text-xs text-gray-300 leading-relaxed font-mono bg-[#161B22] p-3 rounded-lg border border-[#30363D]">{step.technicalDetails}</p>
                          </div>
                        </div>

                        {/* Deliverables & Compliance */}
                        <div className="space-y-3">
                          <div className="bg-[#0d1117] p-4 rounded-xl border border-[#30363D] space-y-2">
                            <h4 className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Required Deliverables
                            </h4>
                            <ul className="space-y-1.5">
                              {step.deliverables.map((deliv, dIdx) => (
                                <li key={dIdx} className="text-xs text-gray-300 flex items-center gap-2">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                  {deliv}
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="bg-[#0d1117] p-4 rounded-xl border border-[#30363D] space-y-1.5">
                            <h4 className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                              <Shield className="w-3.5 h-3.5 text-amber-400" /> Compliance & Governance Note
                            </h4>
                            <p className="text-xs text-gray-400 italic leading-relaxed">{step.complianceNotes}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Disclaimer */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 text-xs text-gray-400 space-y-3 shadow-xl">
        <p className="leading-relaxed">
          *This guide is specific for <span className="text-white font-semibold">{selectedRegion}</span> users. For Citi Partners, onboarding procedures may vary by regions or markets depending on specific business or regulatory requirements. Please contact your Partner Administrator or Relationship Manager for additional information.
        </p>
        <p className="leading-relaxed">
          *For individual developers, the onboarding procedures, process, and requirements do not apply. Individual developers should use the self-service Citi Developer Sandbox portal.
        </p>
      </div>
    </div>
  );
};

export default CitiOnboardingGuideHub;
