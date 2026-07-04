import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Legend
} from 'recharts';
import {
  Plus, X, Trash2, Pencil, Search, Download, Wallet, Stethoscope, Building2,
  Receipt, Home, Car, Baby, Boxes, ChevronDown, ArrowUpRight, ArrowDownRight,
  PiggyBank, Check, Loader2, Activity, SlidersHorizontal, Sun, CalendarDays
} from 'lucide-react';

/* ---------------------------------- config ---------------------------------- */

const INCOME_CATEGORIES = [
  { key: 'clinic_income', label: 'Clinic Income', ink: '#2DD4BF', glow: 'rgba(45,212,191,0.14)', icon: Stethoscope },
  { key: 'rental_income', label: 'Rental Income', ink: '#34D399', glow: 'rgba(52,211,153,0.14)', icon: Building2 },
];

const EXPENSE_CATEGORIES = [
  { key: 'clinic_bills', label: 'Clinic Bills', ink: '#FB7185', glow: 'rgba(251,113,133,0.14)', icon: Receipt },
  { key: 'house', label: 'House Expenditure', ink: '#FBBF24', glow: 'rgba(251,191,36,0.14)', icon: Home },
  { key: 'vehicle', label: 'Vehicle', ink: '#38BDF8', glow: 'rgba(56,189,248,0.14)', icon: Car, subs: ['Car', 'Activa', 'Bike'] },
  { key: 'son', label: "Son's Expense", ink: '#A78BFA', glow: 'rgba(167,139,250,0.14)', icon: Baby },
  { key: 'misc', label: 'Miscellaneous', ink: '#E879F9', glow: 'rgba(232,121,249,0.14)', icon: Boxes },
];

const ALL_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];
const catByKey = (key) => ALL_CATEGORIES.find((c) => c.key === key);

const TX_KEY = 'household-ledger-transactions-v1';
const BUDGET_KEY = 'household-ledger-budgets-v1';

const BG = '#0A0C12';
const CARD_EDGE = '#0F1219';
const TXT = '#E7EAF3';
const MUTED = '#8B92A8';

/* ---------------------------------- utils ---------------------------------- */

const inr = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0);

const compact = (n) => {
  const v = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (v >= 1e7) return sign + (v / 1e7).toFixed(1).replace(/\.0$/, '') + 'Cr';
  if (v >= 1e5) return sign + (v / 1e5).toFixed(1).replace(/\.0$/, '') + 'L';
  if (v >= 1e3) return sign + (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
  return sign + v.toString();
};

const todayStr = () => new Date().toISOString().slice(0, 10);
const thisMonthKey = () => todayStr().slice(0, 7);
const genId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const monthLabel = (key) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }).replace(' ', " '");
};

const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const endOfMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);

const getRange = (filter, custom) => {
  const now = new Date();
  if (filter === 'today') {
    const s = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const e = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    return { start: s, end: e };
  }
  if (filter === 'thisMonth') return { start: startOfMonth(now), end: endOfMonth(now) };
  if (filter === 'lastMonth') {
    const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return { start: startOfMonth(lm), end: endOfMonth(lm) };
  }
  if (filter === 'thisYear') return { start: new Date(now.getFullYear(), 0, 1), end: new Date(now.getFullYear(), 11, 31, 23, 59, 59) };
  if (filter === 'all') return { start: new Date(2000, 0, 1), end: new Date(2100, 0, 1) };
  if (filter === 'custom') {
    const start = custom.from ? new Date(custom.from + 'T00:00:00') : new Date(2000, 0, 1);
    const end = custom.to ? new Date(custom.to + 'T23:59:59') : new Date(2100, 0, 1);
    return { start, end };
  }
  return { start: startOfMonth(now), end: endOfMonth(now) };
};

/* ---------------------------------- component ---------------------------------- */

export default function HouseholdLedger() {
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState({});
  const [loading, setLoading] = useState(true);
  const [saveFlash, setSaveFlash] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState('expense');
  const [editingId, setEditingId] = useState(null);

  const [dateFilter, setDateFilter] = useState('thisMonth');
  const [customRange, setCustomRange] = useState({ from: '', to: '' });
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showBudgets, setShowBudgets] = useState(false);

  /* ---- load ---- */
  useEffect(() => {
    (async () => {
      let tx = [];
      let bud = {};
      try {
        const r = await window.storage.get(TX_KEY);
        if (r && r.value) tx = JSON.parse(r.value);
      } catch (e) { /* nothing saved yet */ }
      try {
        const r = await window.storage.get(BUDGET_KEY);
        if (r && r.value) bud = JSON.parse(r.value);
      } catch (e) { /* nothing saved yet */ }
      setTransactions(tx);
      setBudgets(bud);
      setLoading(false);
    })();
  }, []);

  const flashSaved = () => {
    setSaveFlash(true);
    setTimeout(() => setSaveFlash(false), 1400);
  };

  const persistTransactions = useCallback(async (next) => {
    setTransactions(next);
    try {
      await window.storage.set(TX_KEY, JSON.stringify(next));
      flashSaved();
    } catch (e) { console.error('save failed', e); }
  }, []);

  const persistBudgets = useCallback(async (next) => {
    setBudgets(next);
    try {
      await window.storage.set(BUDGET_KEY, JSON.stringify(next));
      flashSaved();
    } catch (e) { console.error('save failed', e); }
  }, []);

  /* ---- CRUD ---- */
  const upsertTransaction = (data) => {
    if (editingId) {
      persistTransactions(transactions.map((t) => (t.id === editingId ? { ...data, id: editingId } : t)));
    } else {
      persistTransactions([{ ...data, id: genId() }, ...transactions]);
    }
    setShowForm(false);
    setEditingId(null);
  };

  const deleteTransaction = (id) => persistTransactions(transactions.filter((t) => t.id !== id));

  const openAdd = (type) => { setFormType(type); setEditingId(null); setShowForm(true); };
  const openEdit = (t) => { setFormType(t.type); setEditingId(t.id); setShowForm(true); };

  /* ---- always-on Today / This Month counters (reset automatically, nothing deleted) ---- */
  const todaySums = useMemo(() => {
    const today = todayStr();
    const tx = transactions.filter((t) => t.date === today);
    const income = tx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = tx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { income, expense, net: income - expense, count: tx.length };
  }, [transactions]);

  const monthSums = useMemo(() => {
    const mk = thisMonthKey();
    const tx = transactions.filter((t) => t.date.slice(0, 7) === mk);
    const income = tx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = tx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { income, expense, net: income - expense, count: tx.length };
  }, [transactions]);

  /* ---- derived data for the explorable period below ---- */
  const range = useMemo(() => getRange(dateFilter, customRange), [dateFilter, customRange]);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      const d = new Date(t.date + 'T00:00:00');
      if (d < range.start || d > range.end) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const cat = catByKey(t.category)?.label.toLowerCase() || '';
        if (!(t.note || '').toLowerCase().includes(q) && !cat.includes(q) && !(t.subcategory || '').toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [transactions, range, categoryFilter, searchQuery]);

  const totalIncome = useMemo(() => filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0), [filtered]);
  const totalExpense = useMemo(() => filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0), [filtered]);
  const net = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? (net / totalIncome) * 100 : 0;

  const incomeBreakdown = useMemo(() => INCOME_CATEGORIES.map((c) => {
    const amt = filtered.filter((t) => t.type === 'income' && t.category === c.key).reduce((s, t) => s + t.amount, 0);
    return { ...c, amount: amt, pct: totalIncome > 0 ? (amt / totalIncome) * 100 : 0 };
  }), [filtered, totalIncome]);

  const expenseBreakdown = useMemo(() => EXPENSE_CATEGORIES.map((c) => {
    const catTx = filtered.filter((t) => t.type === 'expense' && t.category === c.key);
    const amt = catTx.reduce((s, t) => s + t.amount, 0);
    let subs = null;
    if (c.subs) {
      subs = c.subs.map((s) => ({
        label: s,
        amount: catTx.filter((t) => t.subcategory === s).reduce((sum, t) => sum + t.amount, 0),
      }));
    }
    return { ...c, amount: amt, pct: totalExpense > 0 ? (amt / totalExpense) * 100 : 0, subs };
  }), [filtered, totalExpense]);

  const pieData = useMemo(
    () => expenseBreakdown.filter((c) => c.amount > 0).map((c) => ({ name: c.label, value: c.amount, fill: c.ink })),
    [expenseBreakdown]
  );

  const trend = useMemo(() => {
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    return months.map((key) => {
      const inMonth = transactions.filter((t) => t.date.slice(0, 7) === key);
      return {
        month: monthLabel(key),
        Income: inMonth.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
        Expense: inMonth.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
      };
    });
  }, [transactions]);

  /* ---- CSV export ---- */
  const exportCSV = () => {
    const header = 'Date,Type,Category,Subcategory,Amount,Note\n';
    const rows = filtered.map((t) => {
      const cat = catByKey(t.category)?.label || t.category;
      const note = (t.note || '').replace(/"/g, '""');
      return `${t.date},${t.type},"${cat}","${t.subcategory || ''}",${t.amount},"${note}"`;
    }).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `household-ledger-${dateFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  /* ---------------------------------- render ---------------------------------- */

  if (loading) {
    return (
      <div style={{ background: BG, color: MUTED }} className="min-h-[600px] flex items-center justify-center font-sans text-sm">
        <Loader2 className="w-4 h-4 animate-spin mr-2" /> Waking up the dashboard…
      </div>
    );
  }

  return (
    <div style={{ background: BG, color: TXT }} className="min-h-screen w-full font-sans relative overflow-hidden">
      <style>{`
        @keyframes pulseGlow { 0%,100% { opacity: 0.55; transform: scale(1);} 50% { opacity: 1; transform: scale(1.06);} }
        @keyframes ring { 0% { transform: scale(0.9); opacity: 0.6;} 100% { transform: scale(1.6); opacity: 0;} }
        @keyframes riseIn { from { opacity: 0; transform: translateY(10px);} to { opacity: 1; transform: translateY(0);} }
        .pulse-dot { animation: pulseGlow 2s ease-in-out infinite; }
        .pulse-ring { animation: ring 2s ease-out infinite; }
        .rise { animation: riseIn 0.5s ease both; }
        @media (prefers-reduced-motion: reduce) { .pulse-dot, .pulse-ring, .rise { animation: none; } }
        .glass { background: rgba(255,255,255,0.035); backdrop-filter: blur(16px); border: 1px solid rgba(255,255,255,0.08); }
        .ink { font-variant-numeric: tabular-nums; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
        ::-webkit-scrollbar { height: 8px; width: 8px; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 4px; }
        select option { background: #12141C; color: #E7EAF3; }
      `}</style>

      {/* ambient glow blobs */}
      <div className="pointer-events-none absolute -top-32 -left-24 w-[420px] h-[420px] rounded-full opacity-30 blur-[110px]" style={{ background: 'radial-gradient(circle, #2DD4BF, transparent 70%)' }} />
      <div className="pointer-events-none absolute top-1/3 -right-24 w-[420px] h-[420px] rounded-full opacity-25 blur-[110px]" style={{ background: 'radial-gradient(circle, #A78BFA, transparent 70%)' }} />
      <div className="pointer-events-none absolute bottom-0 left-1/4 w-[360px] h-[360px] rounded-full opacity-20 blur-[110px]" style={{ background: 'radial-gradient(circle, #FB7185, transparent 70%)' }} />

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-10 relative">

        {/* ---------- header ---------- */}
        <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 rise">
          <div>
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#2DD4BF]" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#2DD4BF]" />
              </span>
              <span className="text-[11px] tracking-[0.2em] uppercase font-medium text-[#2DD4BF]">Live · Auto-saving</span>
            </div>
            <h1 className="mt-2 font-sans font-semibold tracking-tight text-[32px] sm:text-[42px] leading-tight text-white">
              Pulse<span style={{ color: '#2DD4BF' }}>.</span>
              <span className="ml-2 align-middle text-[10px] font-medium uppercase tracking-wider px-2 py-1 rounded-full" style={{ background: 'rgba(167,139,250,0.15)', color: '#A78BFA' }}>Demo — sample data</span>
            </h1>
            <p className="mt-1 text-sm max-w-md" style={{ color: MUTED }}>
              Clinic and rental income against every household expense — tracked by the day, totalled by the month.
            </p>
          </div>

          <div className="relative w-[112px] h-[112px] shrink-0 flex items-center justify-center">
            <div className="pulse-dot absolute inset-0 rounded-full blur-xl" style={{ background: todaySums.net >= 0 ? 'rgba(45,212,191,0.35)' : 'rgba(251,113,133,0.35)' }} />
            <div className="relative w-full h-full rounded-full glass flex flex-col items-center justify-center text-center">
              <span className="text-[8px] tracking-widest uppercase" style={{ color: MUTED }}>Today</span>
              <span className="font-semibold text-base ink mt-0.5" style={{ color: todaySums.net >= 0 ? '#2DD4BF' : '#FB7185' }}>
                {compact(todaySums.net)}
              </span>
              <span className="text-[8px] tracking-widest uppercase mt-0.5" style={{ color: MUTED }}>net</span>
            </div>
          </div>
        </header>

        {/* ---------- save flash ---------- */}
        <div className={`fixed top-4 right-4 z-50 transition-all duration-300 ${saveFlash ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'}`}>
          <div className="flex items-center gap-1.5 text-white text-xs px-3 py-1.5 rounded-full shadow-lg" style={{ background: '#12141C', border: '1px solid rgba(45,212,191,0.4)' }}>
            <Check className="w-3.5 h-3.5" style={{ color: '#2DD4BF' }} /> Saved
          </div>
        </div>

        {/* ---------- Today / This Month strips (always current, never manually reset) ---------- */}
        <div className="mt-7 grid sm:grid-cols-2 gap-3 rise">
          <PeriodStrip icon={Sun} label="Today" accent="#2DD4BF" sums={todaySums} caption="Resets itself at midnight — nothing carries over." />
          <PeriodStrip icon={CalendarDays} label="This Month" accent="#A78BFA" sums={monthSums} caption="Starts fresh on the 1st, every month." />
        </div>

        {/* ---------- toolbar ---------- */}
        <div className="mt-7 flex flex-wrap items-center gap-2 rise">
          <span className="text-[11px] uppercase tracking-wider mr-1" style={{ color: MUTED }}>Explore:</span>
          <FilterSelect value={dateFilter} onChange={setDateFilter} />
          {dateFilter === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input type="date" value={customRange.from} onChange={(e) => setCustomRange((r) => ({ ...r, from: e.target.value }))}
                className="text-xs glass rounded-md px-2 py-1.5 outline-none text-white" />
              <span className="text-xs" style={{ color: MUTED }}>to</span>
              <input type="date" value={customRange.to} onChange={(e) => setCustomRange((r) => ({ ...r, to: e.target.value }))}
                className="text-xs glass rounded-md px-2 py-1.5 outline-none text-white" />
            </div>
          )}

          <div className="relative flex-1 min-w-[140px] max-w-[220px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: MUTED }} />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes, category…"
              className="w-full text-xs glass rounded-md pl-8 pr-2 py-1.5 outline-none text-white placeholder:text-[#6B7280]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs glass rounded-md px-2 py-1.5 outline-none text-white"
          >
            <option value="all">All categories</option>
            {ALL_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>

          <button onClick={() => setShowBudgets((v) => !v)}
            className="text-xs flex items-center gap-1 px-2.5 py-1.5 rounded-md transition-colors glass hover:bg-white/[0.08]"
            style={showBudgets ? { background: 'rgba(167,139,250,0.18)', borderColor: 'rgba(167,139,250,0.4)' } : {}}>
            <SlidersHorizontal className="w-3.5 h-3.5" /> Budgets
          </button>

          <button onClick={exportCSV}
            className="text-xs flex items-center gap-1 px-2.5 py-1.5 rounded-md glass hover:bg-white/[0.08] transition-colors">
            <Download className="w-3.5 h-3.5" /> Export
          </button>

          <button
            onClick={() => {
              if (window.confirm('Clear all sample data and start with an empty ledger?')) {
                persistTransactions([])
              }
            }}
            className="text-xs flex items-center gap-1 px-2.5 py-1.5 rounded-md glass hover:bg-white/[0.08] transition-colors"
            style={{ color: '#FB7185' }}
          >
            <Trash2 className="w-3.5 h-3.5" /> Reset demo data
          </button>

          <div className="flex-1" />

          <button onClick={() => openAdd('income')}
            className="text-xs font-medium flex items-center gap-1 px-3 py-1.5 rounded-md text-[#04140F] hover:brightness-110 transition-all shadow-[0_0_20px_rgba(45,212,191,0.35)]" style={{ background: '#2DD4BF' }}>
            <Plus className="w-3.5 h-3.5" /> Income
          </button>
          <button onClick={() => openAdd('expense')}
            className="text-xs font-medium flex items-center gap-1 px-3 py-1.5 rounded-md text-[#210608] hover:brightness-110 transition-all shadow-[0_0_20px_rgba(251,113,133,0.3)]" style={{ background: '#FB7185' }}>
            <Plus className="w-3.5 h-3.5" /> Expense
          </button>
        </div>

        {/* ---------- summary cards for the selected period ---------- */}
        <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3 rise">
          <SummaryCard label="Income" value={totalIncome} icon={ArrowUpRight} color="#2DD4BF" />
          <SummaryCard label="Expenses" value={totalExpense} icon={ArrowDownRight} color="#FB7185" />
          <SummaryCard label="Net Balance" value={net} icon={Wallet} color={net >= 0 ? '#2DD4BF' : '#FB7185'} />
          <SummaryCard label="Savings Rate" value={`${savingsRate.toFixed(0)}%`} raw icon={PiggyBank} color="#A78BFA" />
        </div>

        {showBudgets && (
          <BudgetsPanel expenseBreakdown={expenseBreakdown} budgets={budgets} onSave={persistBudgets} />
        )}

        {/* ---------- charts ---------- */}
        <div className="mt-6 grid lg:grid-cols-5 gap-4">
          <div className="lg:col-span-3 glass rounded-2xl p-4 sm:p-5">
            <h3 className="font-semibold text-[15px] text-white mb-1">Income vs. expenses — last 6 months</h3>
            <p className="text-[11px] mb-3" style={{ color: MUTED }}>Independent of the filter above, so the trend line always tells the full story.</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trend} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: MUTED }} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} tickLine={false} />
                  <YAxis tickFormatter={compact} tick={{ fontSize: 11, fill: MUTED }} axisLine={false} tickLine={false} width={40} />
                  <Tooltip formatter={(v) => inr(v)} contentStyle={{ background: '#12141C', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }} itemStyle={{ color: TXT }} labelStyle={{ color: TXT }} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                  <Legend wrapperStyle={{ fontSize: 11, color: MUTED }} />
                  <Bar dataKey="Income" fill="#2DD4BF" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Expense" fill="#FB7185" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-2 glass rounded-2xl p-4 sm:p-5">
            <h3 className="font-semibold text-[15px] text-white mb-1">Where expenses go</h3>
            <p className="text-[11px] mb-2" style={{ color: MUTED }}>Selected period</p>
            {pieData.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-xs" style={{ color: MUTED }}>No expenses recorded yet.</div>
            ) : (
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={72} paddingAngle={3}>
                      {pieData.map((entry, i) => <Cell key={i} fill={entry.fill} stroke={CARD_EDGE} strokeWidth={2} />)}
                    </Pie>
                    <Tooltip formatter={(v) => inr(v)} contentStyle={{ background: '#12141C', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }} itemStyle={{ color: TXT }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="mt-2 space-y-1">
              {expenseBreakdown.filter((c) => c.amount > 0).map((c) => (
                <div key={c.key} className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1.5" style={{ color: '#C7CCDB' }}><span className="w-2 h-2 rounded-full" style={{ background: c.ink }} />{c.label}</span>
                  <span className="ink text-white">{inr(c.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ---------- income & expense breakdown ---------- */}
        <div className="mt-4 grid lg:grid-cols-2 gap-4">
          <BreakdownCard title="Income sources" items={incomeBreakdown} />
          <ExpenseBreakdownCard items={expenseBreakdown} />
        </div>

        {/* ---------- transactions table ---------- */}
        <div className="mt-6 glass rounded-2xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b flex items-center justify-between" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
            <h3 className="font-semibold text-[15px] text-white flex items-center gap-2"><Activity className="w-4 h-4" style={{ color: '#2DD4BF' }} /> Entries</h3>
            <span className="text-[11px]" style={{ color: MUTED }}>{filtered.length} transaction{filtered.length !== 1 ? 's' : ''}</span>
          </div>

          {filtered.length === 0 ? (
            <div className="py-14 text-center text-sm" style={{ color: MUTED }}>
              Nothing here yet. Add your first entry with the buttons above.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[560px]">
                <thead>
                  <tr className="text-left text-[10px] uppercase tracking-wider border-b" style={{ color: MUTED, borderColor: 'rgba(255,255,255,0.08)' }}>
                    <th className="px-4 sm:px-5 py-2 font-medium">Date</th>
                    <th className="px-2 py-2 font-medium">Category</th>
                    <th className="px-2 py-2 font-medium hidden sm:table-cell">Note</th>
                    <th className="px-2 py-2 font-medium text-right">Amount</th>
                    <th className="px-4 sm:px-5 py-2 font-medium w-16"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t) => {
                    const cat = catByKey(t.category);
                    const Icon = cat?.icon || Boxes;
                    return (
                      <tr key={t.id} className="border-b last:border-0 hover:bg-white/[0.03] group" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                        <td className="px-4 sm:px-5 py-2.5 whitespace-nowrap ink text-xs sm:text-sm" style={{ color: MUTED }}>
                          {new Date(t.date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
                        </td>
                        <td className="px-2 py-2.5">
                          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm" style={{ color: cat?.ink }}>
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            {cat?.label}{t.subcategory ? ` · ${t.subcategory}` : ''}
                          </span>
                        </td>
                        <td className="px-2 py-2.5 hidden sm:table-cell text-xs sm:text-sm max-w-[220px] truncate" style={{ color: MUTED }}>{t.note || '—'}</td>
                        <td className="px-2 py-2.5 text-right ink font-medium text-xs sm:text-sm" style={{ color: t.type === 'income' ? '#2DD4BF' : '#FB7185' }}>
                          {t.type === 'income' ? '+' : '−'}{inr(t.amount)}
                        </td>
                        <td className="px-4 sm:px-5 py-2.5">
                          <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => openEdit(t)} className="p-1 rounded hover:bg-white/10" style={{ color: MUTED }}><Pencil className="w-3.5 h-3.5" /></button>
                            <button onClick={() => deleteTransaction(t.id)} className="p-1 rounded hover:bg-[#FB7185]/10" style={{ color: '#FB7185' }}><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-[11px]" style={{ color: MUTED }}>
          Every entry is saved automatically. Today and This Month always reflect only their own period — history stays untouched underneath.
        </p>
      </div>

      {showForm && (
        <TransactionForm
          type={formType}
          setType={setFormType}
          initial={editingId ? transactions.find((t) => t.id === editingId) : null}
          onCancel={() => { setShowForm(false); setEditingId(null); }}
          onSave={upsertTransaction}
        />
      )}
    </div>
  );
}

/* ---------------------------------- subcomponents ---------------------------------- */

function PeriodStrip({ icon: Icon, label, accent, sums, caption }) {
  return (
    <div className="glass rounded-2xl p-4 sm:p-5 relative overflow-hidden">
      <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full blur-3xl opacity-25" style={{ background: accent }} />
      <div className="relative flex items-center justify-between mb-3">
        <span className="flex items-center gap-1.5 text-xs font-medium" style={{ color: accent }}>
          <Icon className="w-3.5 h-3.5" /> {label}
        </span>
        <span className="text-[10px]" style={{ color: MUTED }}>{sums.count} entr{sums.count === 1 ? 'y' : 'ies'}</span>
      </div>
      <div className="relative grid grid-cols-3 gap-2">
        <div>
          <div className="text-[9px] uppercase tracking-wider" style={{ color: MUTED }}>In</div>
          <div className="ink text-sm text-white mt-0.5">{compact(sums.income)}</div>
        </div>
        <div>
          <div className="text-[9px] uppercase tracking-wider" style={{ color: MUTED }}>Out</div>
          <div className="ink text-sm text-white mt-0.5">{compact(sums.expense)}</div>
        </div>
        <div>
          <div className="text-[9px] uppercase tracking-wider" style={{ color: MUTED }}>Net</div>
          <div className="ink text-sm mt-0.5" style={{ color: sums.net >= 0 ? '#2DD4BF' : '#FB7185' }}>{compact(sums.net)}</div>
        </div>
      </div>
      <p className="relative text-[10px] mt-3" style={{ color: MUTED }}>{caption}</p>
    </div>
  );
}

function FilterSelect({ value, onChange }) {
  const options = [
    { v: 'today', l: 'Today' },
    { v: 'thisMonth', l: 'This month' },
    { v: 'lastMonth', l: 'Last month' },
    { v: 'thisYear', l: 'This year' },
    { v: 'all', l: 'All time' },
    { v: 'custom', l: 'Custom range' },
  ];
  return (
    <div className="relative">
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="appearance-none text-xs rounded-md pl-3 pr-7 py-1.5 outline-none cursor-pointer text-[#04140F] font-medium" style={{ background: '#2DD4BF' }}>
        {options.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
      <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-[#04140F]" />
    </div>
  );
}

function SummaryCard({ label, value, icon: Icon, color, raw }) {
  return (
    <div className="glass rounded-2xl p-3.5 sm:p-4 rise">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-wider" style={{ color: MUTED }}>{label}</span>
        <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ background: color + '22' }}>
          <Icon className="w-3.5 h-3.5" style={{ color }} />
        </div>
      </div>
      <div className="mt-1.5 font-semibold text-xl sm:text-2xl ink text-white">
        {raw ? value : inr(value)}
      </div>
    </div>
  );
}

function BreakdownCard({ title, items }) {
  return (
    <div className="glass rounded-2xl p-4 sm:p-5">
      <h3 className="font-semibold text-[15px] text-white mb-3">{title}</h3>
      <div className="space-y-3">
        {items.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.key}>
              <div className="flex items-center justify-between text-xs sm:text-sm mb-1">
                <span className="flex items-center gap-1.5" style={{ color: '#C7CCDB' }}><Icon className="w-3.5 h-3.5" style={{ color: c.ink }} />{c.label}</span>
                <span className="ink text-white">{inr(c.amount)} <span style={{ color: MUTED }}>· {c.pct.toFixed(0)}%</span></span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
                <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(c.pct, 100)}%`, background: c.ink }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ExpenseBreakdownCard({ items }) {
  return (
    <div className="glass rounded-2xl p-4 sm:p-5">
      <h3 className="font-semibold text-[15px] text-white mb-3">Where it went</h3>
      <div className="space-y-3">
        {items.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.key}>
              <div className="flex items-center justify-between text-xs sm:text-sm mb-1">
                <span className="flex items-center gap-1.5" style={{ color: '#C7CCDB' }}><Icon className="w-3.5 h-3.5" style={{ color: c.ink }} />{c.label}</span>
                <span className="ink text-white">{inr(c.amount)} <span style={{ color: MUTED }}>· {c.pct.toFixed(0)}%</span></span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
                <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(c.pct, 100)}%`, background: c.ink }} />
              </div>
              {c.subs && c.amount > 0 && (
                <div className="mt-1.5 ml-5 flex flex-wrap gap-1.5">
                  {c.subs.filter((s) => s.amount > 0).map((s) => (
                    <span key={s.label} className="text-[10px] px-2 py-0.5 rounded-full" style={{ border: `1px solid ${c.ink}55`, color: c.ink, background: c.glow }}>
                      {s.label} · {inr(s.amount)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BudgetsPanel({ expenseBreakdown, budgets, onSave }) {
  const [draft, setDraft] = useState(budgets);
  useEffect(() => setDraft(budgets), [budgets]);

  return (
    <div className="mt-4 glass rounded-2xl p-4 sm:p-5 rise">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-[15px] text-white">Monthly budgets</h3>
        <button onClick={() => onSave(draft)} className="text-xs font-medium px-3 py-1.5 rounded-md text-[#04140F]" style={{ background: '#2DD4BF' }}>
          Save budgets
        </button>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        {expenseBreakdown.map((c) => {
          const limit = Number(draft[c.key] || 0);
          const pct = limit > 0 ? (c.amount / limit) * 100 : 0;
          const barColor = pct > 100 ? '#FB7185' : pct > 80 ? '#FBBF24' : '#2DD4BF';
          return (
            <div key={c.key}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span style={{ color: '#C7CCDB' }}>{c.label}</span>
                <div className="flex items-center gap-1">
                  <span style={{ color: MUTED }}>₹</span>
                  <input
                    type="number"
                    value={draft[c.key] || ''}
                    onChange={(e) => setDraft((d) => ({ ...d, [c.key]: e.target.value }))}
                    placeholder="no limit"
                    className="w-20 text-right text-xs rounded px-1.5 py-0.5 outline-none text-white glass"
                  />
                </div>
              </div>
              {limit > 0 && (
                <>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
                    <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(pct, 100)}%`, background: barColor }} />
                  </div>
                  <div className="text-[10px] mt-0.5" style={{ color: MUTED }}>{inr(c.amount)} of {inr(limit)} spent</div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TransactionForm({ type, setType, initial, onCancel, onSave }) {
  const cats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const [category, setCategory] = useState(initial?.category || cats[0].key);
  const [subcategory, setSubcategory] = useState(initial?.subcategory || '');
  const [amount, setAmount] = useState(initial?.amount || '');
  const [date, setDate] = useState(initial?.date || todayStr());
  const [note, setNote] = useState(initial?.note || '');
  const [error, setError] = useState('');

  useEffect(() => {
    const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!list.find((c) => c.key === category)) {
      setCategory(list[0].key);
      setSubcategory('');
    }
  }, [type]); // eslint-disable-line

  const activeCat = cats.find((c) => c.key === category);

  const submit = (e) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!amt || amt <= 0) return setError('Enter an amount greater than zero.');
    if (!date) return setError('Pick a date.');
    if (activeCat?.subs && !subcategory) return setError('Choose Car, Activa or Bike.');
    setError('');
    onSave({ type, category, subcategory: activeCat?.subs ? subcategory : '', amount: amt, date, note: note.trim() });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-0 sm:px-4">
      <form onSubmit={submit} className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto glass" style={{ background: '#12141C' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg text-white">{initial ? 'Edit entry' : 'New entry'}</h3>
          <button type="button" onClick={onCancel} className="p-1 rounded hover:bg-white/10" style={{ color: MUTED }}><X className="w-4 h-4" /></button>
        </div>

        <div className="flex rounded-lg overflow-hidden mb-4" style={{ border: '1px solid rgba(255,255,255,0.1)' }}>
          <button type="button" onClick={() => setType('income')}
            className="flex-1 text-xs font-medium py-2 transition-colors"
            style={type === 'income' ? { background: '#2DD4BF', color: '#04140F' } : { color: MUTED }}>Income</button>
          <button type="button" onClick={() => setType('expense')}
            className="flex-1 text-xs font-medium py-2 transition-colors"
            style={type === 'expense' ? { background: '#FB7185', color: '#210608' } : { color: MUTED }}>Expense</button>
        </div>

        <label className="block text-[11px] uppercase tracking-wide mb-1" style={{ color: MUTED }}>Category</label>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setSubcategory(''); }}
          className="w-full text-sm rounded-md px-3 py-2 outline-none mb-3 text-white glass">
          {cats.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
        </select>

        {activeCat?.subs && (
          <>
            <label className="block text-[11px] uppercase tracking-wide mb-1" style={{ color: MUTED }}>Vehicle</label>
            <div className="flex gap-2 mb-3">
              {activeCat.subs.map((s) => (
                <button key={s} type="button" onClick={() => setSubcategory(s)}
                  className="flex-1 text-xs py-1.5 rounded-md transition-colors glass"
                  style={subcategory === s ? { background: activeCat.ink, color: '#0A0C12', border: 'none' } : { color: MUTED }}>{s}</button>
              ))}
            </div>
          </>
        )}

        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label className="block text-[11px] uppercase tracking-wide mb-1" style={{ color: MUTED }}>Amount (₹)</label>
            <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0"
              className="w-full text-sm rounded-md px-3 py-2 outline-none text-white glass" />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wide mb-1" style={{ color: MUTED }}>Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
              className="w-full text-sm rounded-md px-3 py-2 outline-none text-white glass" />
          </div>
        </div>

        <label className="block text-[11px] uppercase tracking-wide mb-1" style={{ color: MUTED }}>Note (optional)</label>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Petrol, tuition fee, ceiling repair…"
          className="w-full text-sm rounded-md px-3 py-2 outline-none mb-2 text-white glass" />

        {error && <p className="text-xs mb-2" style={{ color: '#FB7185' }}>{error}</p>}

        <div className="flex gap-2 mt-4">
          <button type="button" onClick={onCancel} className="flex-1 text-sm py-2 rounded-md glass hover:bg-white/10 transition-colors" style={{ color: '#C7CCDB' }}>Cancel</button>
          <button type="submit" className="flex-1 text-sm py-2 rounded-md hover:brightness-110 transition-all font-medium"
            style={{ background: type === 'income' ? '#2DD4BF' : '#FB7185', color: type === 'income' ? '#04140F' : '#210608' }}>
            {initial ? 'Save changes' : 'Add entry'}
          </button>
        </div>
      </form>
    </div>
  );
}
