"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  apiFetch,
  DEMO_CREDENTIALS,
  getAccessToken,
  loginWithCredentials,
  type HealthCheckResponse,
} from "@/lib/api";

type FeedFilter = "all" | "reconciled" | "attention";
type RoleMode = "landlord" | "agency";

interface PaybillTransaction {
  id: string;
  tenant: string;
  unit: string;
  mpesaRef: string;
  timestamp: string;
  amount: string;
  status: "reconciled" | "partial" | "suspense";
  badge: string;
  note: string;
}

const PAYBILL_FEED: PaybillTransaction[] = [
  {
    id: "tx-1",
    tenant: "Wanjiku Kamau",
    unit: "Unit B-204",
    mpesaRef: "SJ48K92LMQ",
    timestamp: "09 Dec, 08:14",
    amount: "KES 65,000.00",
    status: "reconciled",
    badge: "Reconciled",
    note: "Rent + Water · FIFO auto-allocated",
  },
  {
    id: "tx-2",
    tenant: "Brian Ochieng",
    unit: "Unit A-102",
    mpesaRef: "SJ48K71PQR",
    timestamp: "09 Dec, 07:49",
    amount: "KES 48,500.00",
    status: "reconciled",
    badge: "Reconciled",
    note: "Rent + Service charge · Receipt sent",
  },
  {
    id: "tx-3",
    tenant: "Amina Hassan",
    unit: "Unit C-301",
    mpesaRef: "SJ47M19XYZ",
    timestamp: "08 Dec, 19:22",
    amount: "KES 30,000.00",
    status: "partial",
    badge: "Partial · Bal 15k",
    note: "Matched by phone · Open bal KES 15,000.00",
  },
  {
    id: "tx-4",
    tenant: "Unmatched Ref: 'HOUSE4'",
    unit: "Suspense Queue",
    mpesaRef: "SJ47L04WNA",
    timestamp: "08 Dec, 16:05",
    amount: "KES 22,000.00",
    status: "suspense",
    badge: "Needs Review",
    note: "Held safely in Suspense · 1-click assign",
  },
];

const PORTFOLIO_ARCHETYPES = [
  {
    tag: "RESIDENTIAL BLOCKS",
    title: "Apartments & Bedsitters",
    description:
      "Automated monthly rent invoicing, water meter readings, security deposit ledgers, and instant M-Pesa Paybill receipts.",
    image: "/images/kilimani-apartments.jpg",
    alt: "Modern residential apartment building in Kilimani, Nairobi",
    meta: "Kilimani · Kileleshwa · Roysambu",
  },
  {
    tag: "COMMERCIAL & MIXED-USE",
    title: "Office & Retail Spaces",
    description:
      "Manage service charge apportionments, annual lease escalations, multi-owner equity splits, and audit-ready statements.",
    image: "/images/westlands-commercial.jpg",
    alt: "Modern commercial office tower in Westlands, Nairobi",
    meta: "Westlands · Upper Hill · CBD",
  },
  {
    tag: "GATED ESTATES & VILLAS",
    title: "Townhomes & Estates",
    description:
      "Coordinate caretakers on mobile, approve fundi maintenance invoices, and net verified expenses against owner payouts.",
    image: "/images/nyali-villas.jpg",
    alt: "Modern coastal townhomes and gated estate villas in Nyali, Mombasa",
    meta: "Nyali · Runda · Lavington",
  },
];

const ROLE_WORKFLOWS: Record<
  RoleMode,
  {
    eyebrow: string;
    summary: string;
    steps: { code: string; title: string; body: string }[];
  }
> = {
  landlord: {
    eyebrow: "FOR INDIVIDUAL LANDLORDS (5–50 UNITS)",
    summary:
      "Run your own buildings without chasing WhatsApp M-Pesa screenshots or rebuilding spreadsheets every month.",
    steps: [
      {
        code: "STEP 01",
        title: "Add Your Building in 2 Minutes",
        body: "Set up units, monthly rent, water rates, and active tenant leases with a strict single-active-lease guard per unit.",
      },
      {
        code: "STEP 02",
        title: "Connect Your Paybill or Bank",
        body: "Every unit gets a clean account code. Incoming M-Pesa payments match automatically and issue sequential RCPT receipts.",
      },
      {
        code: "STEP 03",
        title: "Give Your Caretaker Mobile Access",
        body: "Caretakers record water meters and maintenance tickets from the field without ever seeing your private financial totals.",
      },
    ],
  },
  agency: {
    eyebrow: "FOR PROPERTY AGENCIES (50–1,500+ UNITS)",
    summary:
      "Give every landlord transparent live statements while enforcing strict team permissions and multi-owner equity splits.",
    steps: [
      {
        code: "STEP 01",
        title: "Multi-Owner Portfolios & Equity",
        body: "Assign multiple owners per building with enforced 100.00% ownership share validation and isolated organization workspaces.",
      },
      {
        code: "STEP 02",
        title: "Role-Based Team Operations",
        body: "Separate OWNER, MANAGER, ACCOUNTANT, and CARETAKER permissions with every invoice adjustment and reversal logged.",
      },
      {
        code: "STEP 03",
        title: "Close Owner Payouts in Minutes",
        body: "Net approved maintenance expenses against collected rent and export clean monthly owner and KRA-ready ledgers.",
      },
    ],
  },
};

const COMPARISON_ROWS = [
  {
    legacy: "Manual M-Pesa SMS copy-paste",
    makao: "Auto-matched in < 3 seconds",
  },
  {
    legacy: "Lost typos & unallocated funds",
    makao: "Explicit Suspense Queue + 1-click assign",
  },
  {
    legacy: "Overwritten Excel cells, no history",
    makao: "Immutable Decimal(14,2) ledger + Audit log",
  },
  {
    legacy: "3 days preparing owner statements",
    makao: "1-click printable receipts & CSV exports",
  },
];

const CAPABILITIES = [
  {
    code: "01 / M-PESA ENGINE",
    title: "Paybill, Bank & Suspense Reconciliation",
    description:
      "Matches incoming Daraja C2B references to unit codes and tenant phone numbers, allocates rent and utilities FIFO, and isolates unmatched typos cleanly.",
    span: "sm:col-span-2",
  },
  {
    code: "02 / MULTI-TENANT RBAC",
    title: "Strict Organization Isolation",
    description:
      "Every organization operates in a scoped tenant silo with OWNER, MANAGER, ACCOUNTANT, and CARETAKER access controls.",
    span: "sm:col-span-1",
  },
  {
    code: "03 / LEASES & DEPOSITS",
    title: "Lease Lifecycle & Deposit Ledgers",
    description:
      "Track move-in dates, escalations, dedicated DepositAccount balances, and transparent move-out settlement deductions.",
    span: "sm:col-span-1",
  },
  {
    code: "04 / OPERATIONS",
    title: "Water Meters, Maintenance & Expenses",
    description:
      "Capture monthly meter readings, track work orders on Web & Expo Mobile, and tie approved repair costs to property P&L.",
    span: "sm:col-span-1",
  },
  {
    code: "05 / AUDIT & KRA",
    title: "Immutable Accounting & Audit Trail",
    description:
      "Never silently delete invoices or payments—use formal credit/debit adjustments and non-destructive reversals backed by append-only audit logs.",
    span: "sm:col-span-1",
  },
];

const PRICING_TIERS = [
  {
    name: "Landlord Starter",
    price: "KES 2,500",
    cadence: "/ month",
    audience: "For individual landlords managing up to 25 units.",
    featured: false,
    cta: "Start Free Account",
    ctaHref: "/login?mode=register",
    features: [
      "M-Pesa Paybill auto-reconciliation",
      "Sequential invoices, receipts & deposit ledger",
      "Water meter billing & arrears tracking",
      "1 Caretaker mobile user included",
    ],
  },
  {
    name: "Growth Agency",
    price: "KES 8,500",
    cadence: "/ month",
    audience: "For agencies managing 26 to 200 units across multiple owners.",
    featured: true,
    cta: "Try Live Demo First",
    ctaHref: "demo",
    features: [
      "Everything in Landlord Starter",
      "Multi-owner equity splits & statements",
      "Unlimited team roles (RBAC) & audit trail",
      "Expense approvals & Suspense Queue workflow",
    ],
  },
  {
    name: "Enterprise Portfolio",
    price: "Custom",
    cadence: "",
    audience: "For institutional estates, SACCOs, and 200+ unit agencies.",
    featured: false,
    cta: "Create Organization",
    ctaHref: "/login?mode=register",
    features: [
      "Dedicated Daraja Paybill & bank sync",
      "Custom KRA & ERP ledger exports",
      "Multi-branch organization workspaces",
      "Dedicated Nairobi onboarding support",
    ],
  },
];

const FAQ_ITEMS = [
  {
    question: "Can we connect our existing Safaricom M-Pesa Paybill or Bank Paybill?",
    answer:
      "Yes. Connect your existing Safaricom Paybill, Till Number, or Bank Paybill (KCB, Equity, NCBA, Co-op) via Daraja C2B callbacks so payments settle directly into your account while Makao reconciles every unit automatically.",
  },
  {
    question: "What happens if a tenant enters the wrong unit code or pays in instalments?",
    answer:
      "Makao checks the unit code first and falls back to the tenant's registered phone number. Partial payments are applied FIFO against the open invoice balance, and truly unmatched deposits land in the Suspense Queue for one-click assignment—zero funds are ever lost.",
  },
  {
    question: "How does Makao protect financial integrity if a mistake is made?",
    answer:
      "Issued invoices and completed payments are immutable. Instead of deleting rows like a spreadsheet, accountants issue formal Credit/Debit adjustments or non-destructive Payment Reversals, each permanently recorded in the Audit Trail.",
  },
  {
    question: "Can caretakers use Makao on their phones without seeing agency finances?",
    answer:
      "Yes. Role-based access control separates OWNER, MANAGER, ACCOUNTANT, and CARETAKER permissions so field caretakers can log meter readings and maintenance tickets on mobile while financial ledgers stay restricted.",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [apiState, setApiState] = useState<"waking" | "online" | "offline">("waking");
  const [hasSession, setHasSession] = useState(false);
  const [launchingDemo, setLaunchingDemo] = useState(false);
  const [demoError, setDemoError] = useState("");
  const [feedFilter, setFeedFilter] = useState<FeedFilter>("all");
  const [roleMode, setRoleMode] = useState<RoleMode>("landlord");
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    // Background health probe wakes cold-started cloud backends before login (D-018)
    apiFetch<HealthCheckResponse>("/health/", { includeOrg: false })
      .then((res) => {
        if (cancelled) return;
        setHasSession(Boolean(getAccessToken()));
        setApiState(res.status === "ok" ? "online" : "offline");
      })
      .catch(() => {
        if (cancelled) return;
        setHasSession(Boolean(getAccessToken()));
        setApiState("offline");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLaunchDemo = async () => {
    setDemoError("");
    setLaunchingDemo(true);
    try {
      await loginWithCredentials(DEMO_CREDENTIALS.email, DEMO_CREDENTIALS.password);
      router.push("/dashboard");
    } catch (err) {
      setDemoError(
        err instanceof Error
          ? err.message
          : "Could not sign into demo workspace. Try manual sign in."
      );
      setLaunchingDemo(false);
    }
  };

  const filteredTransactions = PAYBILL_FEED.filter((tx) => {
    if (feedFilter === "reconciled") return tx.status === "reconciled";
    if (feedFilter === "attention") return tx.status !== "reconciled";
    return true;
  });

  const activeWorkflow = ROLE_WORKFLOWS[roleMode];

  return (
    <div className="min-h-screen bg-[#F6F4EF] text-[#1C1917] flex flex-col">
      {/* Editorial Sticky Header */}
      <header className="sticky top-0 z-40 bg-[#F6F4EF] border-b border-[#D6D3C9]">
        <div className="max-w-7xl mx-auto px-6 h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-[#0F5338] text-white flex items-center justify-center">
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 21h18" />
                  <path d="M5 21V7l7-4 7 4v14" />
                  <path d="M9 21v-6h6v6" />
                </svg>
              </span>
              <span className="font-serif text-xl font-semibold tracking-tight text-[#1C1917]">
                Makao
              </span>
            </Link>

            <nav
              className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#57534E]"
              aria-label="Primary"
            >
              <a href="#reconciliation" className="hover:text-[#0F5338] transition-colors">
                M-Pesa Ledger
              </a>
              <a href="#portfolios" className="hover:text-[#0F5338] transition-colors">
                Portfolios
              </a>
              <a href="#roles" className="hover:text-[#0F5338] transition-colors">
                Landlords &amp; Agencies
              </a>
              <a href="#capabilities" className="hover:text-[#0F5338] transition-colors">
                Capabilities
              </a>
              <a href="#pricing" className="hover:text-[#0F5338] transition-colors">
                Pricing
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono rounded border ${
                apiState === "online"
                  ? "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]"
                  : apiState === "waking"
                  ? "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]"
                  : "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  apiState === "online"
                    ? "bg-[#047857]"
                    : apiState === "waking"
                    ? "bg-[#B45309]"
                    : "bg-[#B91C1C]"
                }`}
              />
              {apiState === "online"
                ? "API ONLINE · DB OK"
                : apiState === "waking"
                ? "WAKING API SERVER..."
                : "API UNREACHABLE"}
            </span>

            {hasSession ? (
              <Link
                href="/dashboard"
                className="px-4 py-2 rounded-full bg-[#0F5338] hover:bg-[#0B3F2A] text-white text-xs sm:text-sm font-medium transition-colors"
              >
                Open Workspace
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3.5 py-2 text-xs sm:text-sm font-medium text-[#1C1917] hover:text-[#0F5338] transition-colors"
                >
                  Sign In
                </Link>
                <button
                  type="button"
                  onClick={handleLaunchDemo}
                  disabled={launchingDemo}
                  className="px-4 sm:px-5 py-2 rounded-full bg-[#0F5338] hover:bg-[#0B3F2A] text-white text-xs sm:text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {launchingDemo ? "Starting Demo..." : "Try Live Demo"}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* SECTION 1: Editorial Split Hero (Concept B Foundation + D-018 Hooks) */}
        <section className="py-12 lg:py-20 px-6">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-[#FFFFFF] border border-[#D6D3C9]">
                <span className="w-2 h-2 rounded-full bg-[#9A3412]" />
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#9A3412]">
                  Built for East African Real Estate
                </span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-semibold tracking-tight text-[#1C1917] leading-[1.08]">
                The Operating System for Modern Kenyan Portfolios.
              </h1>

              <p className="text-base sm:text-lg text-[#57534E] leading-relaxed">
                From Kilimani residential blocks to Westlands commercial towers and Nyali
                coastal estates—manage every building, lease, caretaker, and M-Pesa Paybill
                shilling on one immutable ledger.
              </p>

              {demoError && (
                <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded text-xs text-[#B91C1C]">
                  {demoError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleLaunchDemo}
                  disabled={launchingDemo}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#0F5338] hover:bg-[#0B3F2A] text-white text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <span>
                    {launchingDemo ? "Launching Demo Workspace..." : "Launch Demo Workspace"}
                  </span>
                  <span aria-hidden="true">&rarr;</span>
                </button>

                <Link
                  href="/login?mode=register"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#FFFFFF] border border-[#D6D3C9] hover:bg-[#EFECE4] text-[#1C1917] text-sm font-semibold transition-colors"
                >
                  Create Organization
                </Link>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs font-mono text-[#78716C] tabular-nums">
                <span>
                  Demo: {DEMO_CREDENTIALS.email} / {DEMO_CREDENTIALS.password}
                </span>
                <span className="hidden sm:inline text-[#D6D3C9]">|</span>
                <Link href="/login" className="text-[#0F5338] hover:underline">
                  Continue with email or Google &rarr;
                </Link>
              </div>
            </div>

            {/* Framed Kenyan Architecture + Solid Floating Portfolio Card */}
            <div className="lg:col-span-7 relative">
              <div className="relative h-[380px] sm:h-[460px] lg:h-[500px] rounded-2xl overflow-hidden border border-[#D6D3C9] bg-[#EFECE4]">
                <Image
                  src="/images/kilimani-apartments.jpg"
                  alt="Modern residential apartment building in Kilimani, Nairobi"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              </div>

              {/* Crisp Solid Floating KPI Card (Zero Glassmorphism) */}
              <div className="mt-4 sm:mt-0 sm:absolute sm:bottom-5 sm:left-5 sm:right-5 p-4 sm:p-5 rounded-xl bg-[#FFFFFF] border border-[#D6D3C9] shadow-sm flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[#9A3412]">
                    KILIMANI PORTFOLIO · 48 UNITS
                  </p>
                  <p className="font-serif text-lg font-semibold text-[#1C1917] mt-0.5">
                    Acacia Ridge Residences
                  </p>
                </div>

                <div className="flex items-center gap-6 sm:gap-8">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-[#78716C]">
                      Occupancy
                    </p>
                    <p className="font-mono text-lg sm:text-xl font-semibold text-[#0F5338] tabular-nums">
                      97.9%
                    </p>
                  </div>
                  <div className="h-8 w-px bg-[#D6D3C9]" aria-hidden="true" />
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-[#78716C]">
                      M-Pesa Collected
                    </p>
                    <p className="font-mono text-lg sm:text-xl font-semibold text-[#0F5338] tabular-nums">
                      KES 3.12M
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Trust Bar (Concept C) */}
        <section className="py-7 px-6 bg-[#EFECE4] border-y border-[#D6D3C9]">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
            <p className="text-xs font-mono uppercase tracking-wider text-[#57534E]">
              Trusted by property teams across Nairobi, Mombasa, Kisumu &amp; Nakuru
            </p>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2 font-serif text-base font-medium text-[#1C1917]">
              <span>Kilimani Estates Ltd</span>
              <span className="text-[#D6D3C9]" aria-hidden="true">·</span>
              <span>Amani Property Advisors</span>
              <span className="text-[#D6D3C9]" aria-hidden="true">·</span>
              <span>Nyali Shores Management</span>
              <span className="text-[#D6D3C9]" aria-hidden="true">·</span>
              <span>Rift Valley Holdings</span>
            </div>
          </div>
        </section>

        {/* SECTION 3: Live M-Pesa Reconciliation Showcase + 3-Step Pipeline (Concept C) */}
        <section id="reconciliation" className="py-18 lg:py-24 px-6 border-b border-[#D6D3C9]">
          <div className="max-w-7xl mx-auto space-y-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              {/* Left Narrative + Financial Proof */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                <span className="text-xs font-mono uppercase tracking-wider text-[#9A3412]">
                  EVERY SHILLING ACCOUNTED FOR
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] leading-tight">
                  From Tenant M-Pesa to Reconciled Ledger in 3 Seconds.
                </h2>
                <p className="text-base text-[#57534E] leading-relaxed">
                  Stop scrolling through SMS confirmations or chasing caretakers for deposit
                  slips. Every Daraja Paybill and bank payment flows through an auditable{" "}
                  <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#EFECE4] text-[#1C1917]">
                    NUMERIC(14,2)
                  </code>{" "}
                  pipeline with automatic FIFO allocation and an explicit Suspense Queue for
                  typos.
                </p>

                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#D6D3C9]">
                  <div>
                    <p className="font-mono text-xl font-semibold text-[#0F5338] tabular-nums">
                      &lt; 3 sec
                    </p>
                    <p className="text-xs text-[#57534E] mt-1">Paybill-to-unit matching</p>
                  </div>
                  <div>
                    <p className="font-mono text-xl font-semibold text-[#0F5338] tabular-nums">
                      100.0%
                    </p>
                    <p className="text-xs text-[#57534E] mt-1">Decimal ledger precision</p>
                  </div>
                  <div>
                    <p className="font-mono text-xl font-semibold text-[#0F5338] tabular-nums">
                      Zero
                    </p>
                    <p className="text-xs text-[#57534E] mt-1">Silently deleted entries</p>
                  </div>
                </div>
              </div>

              {/* Right Interactive Live Paybill Feed */}
              <div className="lg:col-span-7">
                <div className="rounded-xl bg-[#FFFFFF] border border-[#D6D3C9] overflow-hidden">
                  <div className="px-5 py-3.5 bg-[#0F5338] text-white flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#A7F3D0]" />
                      <span className="text-sm font-semibold">
                        Live Paybill Reconciliation Feed
                      </span>
                    </div>
                    <span className="font-mono text-xs text-[#D1FAE5]">
                      Paybill 522533 · Kileleshwa
                    </span>
                  </div>

                  <div className="p-5 space-y-4">
                    {/* KPI Strip */}
                    <div className="grid grid-cols-3 gap-3 p-3.5 rounded-lg bg-[#F6F4EF] border border-[#D6D3C9]">
                      <div>
                        <p className="text-[11px] font-medium text-[#57534E]">Collected (Dec)</p>
                        <p className="font-mono text-sm sm:text-base font-semibold text-[#1C1917] tabular-nums mt-0.5">
                          KES 2,845,000
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium text-[#57534E]">Auto-Matched</p>
                        <p className="font-mono text-sm sm:text-base font-semibold text-[#047857] tabular-nums mt-0.5">
                          64 / 66 Units
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium text-[#57534E]">
                          Arrears &amp; Suspense
                        </p>
                        <p className="font-mono text-sm sm:text-base font-semibold text-[#B45309] tabular-nums mt-0.5">
                          KES 92,000
                        </p>
                      </div>
                    </div>

                    {/* Interactive Filter Pills */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="inline-flex p-1 rounded-lg bg-[#F6F4EF] border border-[#D6D3C9]">
                        {(
                          [
                            { id: "all", label: "All (4)" },
                            { id: "reconciled", label: "Reconciled (2)" },
                            { id: "attention", label: "Partial & Suspense (2)" },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setFeedFilter(tab.id)}
                            className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                              feedFilter === tab.id
                                ? "bg-[#0F5338] text-white"
                                : "text-[#57534E] hover:text-[#1C1917]"
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                      <span className="font-mono text-[11px] text-[#78716C]">
                        Daraja C2B Webhook · Active
                      </span>
                    </div>

                    {/* Transaction Rows */}
                    <div className="divide-y divide-[#E7E2D8] border border-[#D6D3C9] rounded-lg overflow-hidden">
                      {filteredTransactions.map((tx) => (
                        <div
                          key={tx.id}
                          className="p-3.5 bg-[#FFFFFF] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-[#1C1917]">
                                {tx.tenant}
                              </span>
                              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#F6F4EF] border border-[#D6D3C9] text-[#57534E]">
                                {tx.unit}
                              </span>
                            </div>
                            <p className="font-mono text-[11px] text-[#78716C]">
                              Ref: {tx.mpesaRef} · {tx.timestamp}
                            </p>
                            <p className="text-xs text-[#57534E]">{tx.note}</p>
                          </div>

                          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5">
                            <span className="font-mono text-sm font-semibold text-[#1C1917] tabular-nums">
                              {tx.amount}
                            </span>
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                                tx.status === "reconciled"
                                  ? "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]"
                                  : "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]"
                              }`}
                            >
                              {tx.badge}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono text-[#78716C] pt-1">
                      <span>Water &amp; service charge auto-allocated</span>
                      <span className="text-[#0F5338]">Audit Logged · KRA Ready</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 3-Step Money Flow */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: "01",
                  title: "Invoice & Paybill Prompt",
                  body: "Generate monthly rent, water meter, and garbage invoices with sequential INV numbers and unit account references.",
                },
                {
                  step: "02",
                  title: "Instant C2B Matching",
                  body: "Daraja webhooks credit the exact tenant ledger—splitting rent and utilities FIFO, even across partial instalments.",
                },
                {
                  step: "03",
                  title: "Audit-Ready Payouts",
                  body: "Produce monthly landlord disbursement statements, net maintenance expenses, and KRA-ready rent ledgers in one click.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="p-6 rounded-xl bg-[#FFFFFF] border border-[#D6D3C9] flex flex-col gap-3"
                >
                  <span className="inline-flex w-fit px-2.5 py-1 rounded bg-[#ECFDF5] border border-[#A7F3D0] font-mono text-xs font-semibold text-[#047857]">
                    STEP {item.step}
                  </span>
                  <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: Portfolio Archetypes Showcase (Concept B) */}
        <section
          id="portfolios"
          className="py-18 lg:py-24 px-6 bg-[#EFECE4] border-b border-[#D6D3C9]"
        >
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <span className="text-xs font-mono uppercase tracking-wider text-[#9A3412]">
                  PORTFOLIO ARCHETYPES
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-2">
                  Designed for Every Building Type You Manage.
                </h2>
                <p className="text-base text-[#57534E] mt-3">
                  Whether you own a 12-unit apartment block or run an agency managing 1,500
                  commercial and residential leases.
                </p>
              </div>
              <button
                type="button"
                onClick={handleLaunchDemo}
                className="self-start md:self-auto text-sm font-semibold text-[#9A3412] hover:underline cursor-pointer"
              >
                Explore Live Demo Portfolio &rarr;
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {PORTFOLIO_ARCHETYPES.map((card) => (
                <article
                  key={card.title}
                  className="rounded-xl bg-[#FFFFFF] border border-[#D6D3C9] overflow-hidden flex flex-col"
                >
                  <div className="relative h-56 w-full bg-[#E7E2D8]">
                    <Image
                      src={card.image}
                      alt={card.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="p-6 flex flex-col flex-1 justify-between gap-4">
                    <div className="space-y-2">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[#9A3412]">
                        {card.tag}
                      </span>
                      <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
                        {card.title}
                      </h3>
                      <p className="text-sm text-[#57534E] leading-relaxed">
                        {card.description}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#E7E2D8] font-mono text-[11px] text-[#78716C]">
                      {card.meta}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 5: Interactive Role Switcher (Concept D, refined to Concept B aesthetics) */}
        <section id="roles" className="py-18 lg:py-24 px-6 border-b border-[#D6D3C9]">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div className="max-w-2xl">
                <span className="text-xs font-mono uppercase tracking-wider text-[#9A3412]">
                  {activeWorkflow.eyebrow}
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-2">
                  Built for Solo Landlords and 500-Unit Agencies Alike.
                </h2>
                <p className="text-base text-[#57534E] mt-2">{activeWorkflow.summary}</p>
              </div>

              <div
                className="inline-flex self-start p-1 rounded-full bg-[#FFFFFF] border border-[#D6D3C9]"
                role="tablist"
                aria-label="Choose portfolio role"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={roleMode === "landlord"}
                  onClick={() => setRoleMode("landlord")}
                  className={`px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    roleMode === "landlord"
                      ? "bg-[#0F5338] text-white"
                      : "text-[#57534E] hover:text-[#1C1917]"
                  }`}
                >
                  Individual Landlord
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={roleMode === "agency"}
                  onClick={() => setRoleMode("agency")}
                  className={`px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    roleMode === "agency"
                      ? "bg-[#0F5338] text-white"
                      : "text-[#57534E] hover:text-[#1C1917]"
                  }`}
                >
                  Property Agency
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {activeWorkflow.steps.map((item) => (
                <div
                  key={item.code}
                  className="p-7 rounded-xl bg-[#FFFFFF] border border-[#D6D3C9] flex flex-col gap-3"
                >
                  <span className="font-mono text-xs font-semibold text-[#9A3412]">
                    {item.code}
                  </span>
                  <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 6: Spreadsheets vs Makao + Architectural Capabilities Bento (Concept C + A) */}
        <section
          id="capabilities"
          className="py-18 lg:py-24 px-6 bg-[#EFECE4] border-b border-[#D6D3C9]"
        >
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-[#9A3412]">
                  WHY TEAMS SWITCH
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-2 leading-tight">
                  Why Kenyan Agencies Leave Spreadsheets Behind.
                </h2>
                <p className="text-sm sm:text-base text-[#57534E] mt-3 leading-relaxed">
                  Spreadsheets break when a tenant pays in two instalments, a caretaker leaves,
                  or an owner asks for a mid-month arrears breakdown.
                </p>
              </div>

              <div className="rounded-xl bg-[#FFFFFF] border border-[#D6D3C9] overflow-hidden">
                <div className="grid grid-cols-2 px-4 py-3 bg-[#F6F4EF] border-b border-[#D6D3C9] text-xs font-mono uppercase tracking-wider">
                  <span className="text-[#78716C]">Excel &amp; SMS</span>
                  <span className="text-[#0F5338] font-semibold">Makao Platform</span>
                </div>
                <div className="divide-y divide-[#E7E2D8] text-xs sm:text-sm">
                  {COMPARISON_ROWS.map((row) => (
                    <div key={row.legacy} className="grid grid-cols-2 px-4 py-3.5 gap-3">
                      <span className="text-[#78716C]">{row.legacy}</span>
                      <span className="text-[#1C1917] font-medium">{row.makao}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {CAPABILITIES.map((cap) => (
                <div
                  key={cap.code}
                  className={`${cap.span} p-6 rounded-xl bg-[#FFFFFF] border border-[#D6D3C9] flex flex-col gap-2.5`}
                >
                  <span className="font-mono text-[11px] font-semibold text-[#0F5338]">
                    {cap.code}
                  </span>
                  <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
                    {cap.title}
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">{cap.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 7: Deep Forest Security & Isolation Band (Concept C) */}
        <section className="py-16 px-6 bg-[#0F5338] text-white">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex flex-col gap-2">
              <span className="font-mono text-xs uppercase tracking-wider text-[#A7F3D0]">
                TENANT DATA ISOLATION
              </span>
              <h3 className="font-serif text-xl font-semibold">Strict Organization Silos</h3>
              <p className="text-sm text-[#D1FAE5] leading-relaxed">
                Every agency and landlord operates in an explicitly scoped workspace with
                verified cross-tenant isolation at the database and API layers.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <span className="font-mono text-xs uppercase tracking-wider text-[#A7F3D0]">
                ROLE-BASED ACCESS
              </span>
              <h3 className="font-serif text-xl font-semibold">Granular Team Permissions</h3>
              <p className="text-sm text-[#D1FAE5] leading-relaxed">
                Separate what a Caretaker, Accountant, Property Manager, and Owner can view,
                record, adjust, or approve.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <span className="font-mono text-xs uppercase tracking-wider text-[#A7F3D0]">
                FINANCIAL AUDIT TRAIL
              </span>
              <h3 className="font-serif text-xl font-semibold">Immutable Ledger History</h3>
              <p className="text-sm text-[#D1FAE5] leading-relaxed">
                Every invoice adjustment, deposit settlement, and M-Pesa reversal is
                timestamped and attributed to a verified team member.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 8: Editorial Client Story (Concept B) */}
        <section id="stories" className="py-18 lg:py-24 px-6 border-b border-[#D6D3C9]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="relative h-[380px] sm:h-[420px] rounded-2xl overflow-hidden border border-[#D6D3C9] bg-[#EFECE4]">
                <Image
                  src="/images/director-portrait.jpg"
                  alt="Njeri Mwangi, Managing Director at Amani Property Advisors"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover object-top"
                />
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col gap-6">
              <span className="font-mono text-xs uppercase tracking-wider text-[#9A3412]">
                AMANI PROPERTY ADVISORS · 420 UNITS IN NAIROBI
              </span>
              <blockquote className="font-serif text-2xl sm:text-3xl font-medium text-[#1C1917] leading-snug">
                &ldquo;Our landlords used to wait until the 15th of the month for reconciled
                statements. With Makao, M-Pesa Paybill deposits match automatically and owners
                see live collections.&rdquo;
              </blockquote>
              <div>
                <p className="text-base font-semibold text-[#1C1917]">Njeri Mwangi</p>
                <p className="text-sm text-[#57534E]">
                  Managing Director, Amani Property Advisors
                </p>
              </div>
              <div className="grid grid-cols-2 gap-6 pt-6 border-t border-[#D6D3C9]">
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-semibold text-[#0F5338] tabular-nums">
                    4 hrs &rarr; 10 mins
                  </p>
                  <p className="text-xs sm:text-sm text-[#57534E] mt-1">
                    Monthly owner statement preparation
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-semibold text-[#0F5338]">
                    Zero lost receipts
                  </p>
                  <p className="text-xs sm:text-sm text-[#57534E] mt-1">
                    Direct Daraja Paybill &amp; caretaker logs
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 9: Transparent KES Pricing + Interactive FAQ (Concept C + A) */}
        <section
          id="pricing"
          className="py-18 lg:py-24 px-6 bg-[#EFECE4] border-b border-[#D6D3C9]"
        >
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="font-mono text-xs uppercase tracking-wider text-[#9A3412]">
                TRANSPARENT KES PRICING
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-2">
                Simple, Predictable Pricing in Kenyan Shillings.
              </h2>
              <p className="text-base text-[#57534E] mt-3">
                Start with the live demo or create your organization in minutes—no hidden
                M-Pesa reconciliation fees.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {PRICING_TIERS.map((tier) => (
                <article
                  key={tier.name}
                  className={`p-7 rounded-xl bg-[#FFFFFF] flex flex-col justify-between gap-6 ${
                    tier.featured
                      ? "border-2 border-[#0F5338]"
                      : "border border-[#D6D3C9]"
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
                        {tier.name}
                      </h3>
                      {tier.featured && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[11px] font-semibold text-[#047857]">
                          Most Popular
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-1">
                      <span className="font-mono text-3xl font-semibold text-[#1C1917] tabular-nums">
                        {tier.price}
                      </span>
                      {tier.cadence && (
                        <span className="text-sm text-[#57534E]">{tier.cadence}</span>
                      )}
                    </div>

                    <p className="text-sm text-[#57534E]">{tier.audience}</p>

                    <ul className="space-y-2.5 pt-4 border-t border-[#E7E2D8] text-sm text-[#1C1917]">
                      {tier.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <span
                            className="mt-1 inline-block w-1.5 h-1.5 rounded-full bg-[#0F5338] shrink-0"
                            aria-hidden="true"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {tier.ctaHref === "demo" ? (
                    <button
                      type="button"
                      onClick={handleLaunchDemo}
                      disabled={launchingDemo}
                      className="w-full py-3 px-4 rounded-full bg-[#0F5338] hover:bg-[#0B3F2A] text-white text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {launchingDemo ? "Starting Demo..." : tier.cta}
                    </button>
                  ) : (
                    <Link
                      href={tier.ctaHref}
                      className="w-full text-center py-3 px-4 rounded-full border border-[#D6D3C9] hover:bg-[#F6F4EF] text-[#1C1917] text-sm font-semibold transition-colors"
                    >
                      {tier.cta}
                    </Link>
                  )}
                </article>
              ))}
            </div>

            {/* Interactive FAQ Accordion */}
            <div id="faq" className="max-w-4xl mx-auto mt-20">
              <div className="text-center mb-8">
                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                  Frequently Asked Questions
                </h3>
              </div>
              <div className="space-y-3">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div
                      key={item.question}
                      className="rounded-xl bg-[#FFFFFF] border border-[#D6D3C9] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                        aria-expanded={isOpen}
                        className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                      >
                        <span className="font-semibold text-sm sm:text-base text-[#1C1917]">
                          {item.question}
                        </span>
                        <span className="font-mono text-lg text-[#0F5338] shrink-0">
                          {isOpen ? "−" : "+"}
                        </span>
                      </button>
                      {isOpen && (
                        <div className="px-6 pb-5 pt-1 text-sm text-[#57534E] leading-relaxed border-t border-[#E7E2D8]">
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Closing Forest CTA Banner (Concept B) */}
        <section className="py-16 px-6 bg-[#14261E] text-white">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight">
                Bring every building into one clear portfolio.
              </h2>
              <p className="text-sm sm:text-base text-[#D1FAE5] mt-2">
                Explore the pre-loaded Kilimani demo workspace in one click or register your
                organization today.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleLaunchDemo}
                disabled={launchingDemo}
                className="px-6 py-3 rounded-full bg-[#FFFFFF] hover:bg-[#EFECE4] text-[#0F5338] text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {launchingDemo ? "Starting Demo..." : "Launch Live Demo"}
              </button>
              <Link
                href="/login?mode=register"
                className="px-6 py-3 rounded-full border border-[#80BEA6] hover:bg-[#0F5338] text-white text-sm font-semibold transition-colors"
              >
                Create Organization
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Structured 4-Column Footer (Concept B + C) */}
      <footer className="bg-[#F6F4EF] border-t border-[#D6D3C9] py-12 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-[#0F5338] text-white flex items-center justify-center font-mono text-xs">
                M
              </span>
              <span className="font-serif text-lg font-semibold text-[#1C1917]">
                Makao Real Estate Technology
              </span>
            </div>
            <p className="text-sm text-[#57534E] max-w-sm leading-relaxed">
              Financial-grade property management, immutable rent ledgers, and M-Pesa Paybill
              reconciliation built for Kenyan landlords and agencies.
            </p>
            <p className="font-mono text-xs text-[#78716C]">
              Kilimani · Westlands · Nyali · Kisumu
            </p>
          </div>

          <div className="flex flex-col gap-2 text-sm text-[#57534E]">
            <span className="font-mono text-xs uppercase tracking-wider text-[#1C1917] mb-1">
              Platform
            </span>
            <a href="#reconciliation" className="hover:text-[#0F5338]">
              M-Pesa Paybill Sync
            </a>
            <a href="#portfolios" className="hover:text-[#0F5338]">
              Portfolio Archetypes
            </a>
            <a href="#capabilities" className="hover:text-[#0F5338]">
              Immutable Ledgers &amp; RBAC
            </a>
            <a href="#pricing" className="hover:text-[#0F5338]">
              Pricing in KES
            </a>
          </div>

          <div className="flex flex-col gap-2 text-sm text-[#57534E]">
            <span className="font-mono text-xs uppercase tracking-wider text-[#1C1917] mb-1">
              Workspace
            </span>
            <Link href="/login" className="hover:text-[#0F5338]">
              Sign In
            </Link>
            <Link href="/login?mode=register" className="hover:text-[#0F5338]">
              Create Organization
            </Link>
            <Link href="/dashboard" className="hover:text-[#0F5338]">
              Open Dashboard
            </Link>
            <a href="#faq" className="hover:text-[#0F5338]">
              FAQ
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
