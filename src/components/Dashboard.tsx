import React from 'react';
import { db } from '../services/db';
import type { BusinessDocument, UserRole } from '../types';
import { 
  FileText, Briefcase, FileSpreadsheet, DollarSign, Clock, 
  TrendingUp, ArrowRight, Plus, CheckCircle, AlertCircle, XCircle 
} from 'lucide-react';

interface DashboardProps {
  onNavigate: (tab: string, view?: 'list' | 'create' | 'view', docId?: string, docType?: any) => void;
  userRole: UserRole;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate, userRole }) => {
  const stats = db.getDashboardStats();
  
  // Format currency in Indian Rupees format (or generic $)
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'paid':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"><CheckCircle className="w-3.5 h-3.5 mr-1" /> Paid</span>;
      case 'partially_paid':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400"><Clock className="w-3.5 h-3.5 mr-1" /> Partial</span>;
      case 'unpaid':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"><AlertCircle className="w-3.5 h-3.5 mr-1" /> Unpaid</span>;
      case 'overdue':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-200 text-red-900 dark:bg-red-900/60 dark:text-red-300"><XCircle className="w-3.5 h-3.5 mr-1" /> Overdue</span>;
      
      // Job orders
      case 'completed':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">Completed</span>;
      case 'in_progress':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">In Progress</span>;
      case 'approved':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400">Approved</span>;
      case 'pending':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">Pending</span>;
      case 'cancelled':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-400">Cancelled</span>;

      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-400">{status}</span>;
    }
  };

  // SVG Chart Computations (Monthly Sales Bar Chart)
  const maxSales = Math.max(...stats.monthlySales.map(s => s.amount), 10000);
  const chartHeight = 160;
  const barWidth = 32;

  // SVG Chart Computations (Invoice Trends Area Chart)
  const maxTrend = Math.max(...stats.trends.flatMap(t => [t.invoices, t.quotations]), 5);
  const trendHeight = 160;
  const trendWidth = 360;
  const pointsInv = stats.trends.map((t, idx) => {
    const x = (idx / (stats.trends.length - 1 || 1)) * (trendWidth - 40) + 20;
    const y = trendHeight - (t.invoices / maxTrend) * (trendHeight - 40) - 20;
    return `${x},${y}`;
  }).join(' ');

  const pointsQt = stats.trends.map((t, idx) => {
    const x = (idx / (stats.trends.length - 1 || 1)) * (trendWidth - 40) + 20;
    const y = trendHeight - (t.quotations / maxTrend) * (trendHeight - 40) - 20;
    return `${x},${y}`;
  }).join(' ');

  const canCreate = userRole !== 'accountant';

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0 bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700/50">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-slate-800 dark:text-white">
            Workspace Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Overview of company accounts, billables, Quotation conversions and active works.
          </p>
        </div>
        
        {canCreate && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigate('documents', 'create', undefined, 'tax_invoice')}
              className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-sm shadow-blue-500/20"
            >
              <Plus className="w-4 h-4 mr-2" /> New Tax Invoice
            </button>
            <button
              onClick={() => onNavigate('documents', 'create', undefined, 'quotation')}
              className="inline-flex items-center px-4 py-2 text-sm font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-xl transition-all"
            >
              <Plus className="w-4 h-4 mr-2" /> New Quotation
            </button>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* KPI 1 */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Revenue Collected</p>
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mt-1">{formatCurrency(stats.monthlyRevenue)}</h3>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Outstanding</p>
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mt-1">{formatCurrency(stats.pendingPayments)}</h3>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-xl">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Invoices Issued</p>
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mt-1">{stats.totalInvoices}</h3>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 rounded-xl">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Quotations Sent</p>
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mt-1">{stats.totalQuotations}</h3>
          </div>
        </div>

        {/* KPI 5 */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Quote Conv. Rate</p>
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mt-1">{stats.quotationConversionRate}%</h3>
          </div>
        </div>
      </div>

      {/* SVG Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales chart */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
          <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-6">Revenue Collections Trend (Last 6 Months)</h4>
          <div className="flex justify-center items-end h-[180px] w-full pt-4">
            <div className="flex items-end space-x-6">
              {stats.monthlySales.map((s, idx) => {
                const height = (s.amount / maxSales) * chartHeight || 10;
                return (
                  <div key={idx} className="flex flex-col items-center group relative">
                    {/* Tooltip */}
                    <div className="absolute bottom-full mb-2 bg-slate-800 text-white text-[10px] rounded px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-md pointer-events-none z-10">
                      {formatCurrency(s.amount)}
                    </div>
                    {/* Bar */}
                    <div 
                      className="bg-blue-600 rounded-t-lg transition-all duration-500 ease-out group-hover:bg-blue-500 shadow-sm shadow-blue-500/10"
                      style={{ height: `${height}px`, width: `${barWidth}px` }}
                    />
                    {/* Label */}
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 font-medium">{s.month}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Invoice vs Quote trends */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
          <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4">Volume Trends (Quotes vs Invoices)</h4>
          <div className="relative h-[160px] w-full pt-4">
            <svg viewBox={`0 0 ${trendWidth} ${trendHeight}`} className="w-full h-full">
              {/* Grid Lines */}
              <line x1="20" y1="20" x2={trendWidth - 20} y2="20" stroke="#f1f5f9" className="dark:stroke-slate-700/30" strokeWidth="1" />
              <line x1="20" y1={trendHeight / 2} x2={trendWidth - 20} y2={trendHeight / 2} stroke="#f1f5f9" className="dark:stroke-slate-700/30" strokeWidth="1" />
              <line x1="20" y1={trendHeight - 20} x2={trendWidth - 20} y2={trendHeight - 20} stroke="#cbd5e1" className="dark:stroke-slate-700" strokeWidth="1.5" />

              {/* Quotations Area & Path */}
              <polyline
                fill="none"
                stroke="#f59e0b"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={pointsQt}
              />
              {stats.trends.map((t, idx) => {
                const x = (idx / (stats.trends.length - 1 || 1)) * (trendWidth - 40) + 20;
                const y = trendHeight - (t.quotations / maxTrend) * (trendHeight - 40) - 20;
                return (
                  <circle key={`q-${idx}`} cx={x} cy={y} r="4.5" fill="#f59e0b" className="stroke-white dark:stroke-slate-800" strokeWidth="1.5" />
                );
              })}

              {/* Invoices Area & Path */}
              <polyline
                fill="none"
                stroke="#3b82f6"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={pointsInv}
              />
              {stats.trends.map((t, idx) => {
                const x = (idx / (stats.trends.length - 1 || 1)) * (trendWidth - 40) + 20;
                const y = trendHeight - (t.invoices / maxTrend) * (trendHeight - 40) - 20;
                return (
                  <circle key={`i-${idx}`} cx={x} cy={y} r="4.5" fill="#3b82f6" className="stroke-white dark:stroke-slate-800" strokeWidth="1.5" />
                );
              })}
            </svg>
          </div>
          {/* Legend */}
          <div className="flex justify-center space-x-6 mt-4">
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span className="w-3 h-3 rounded-full bg-blue-500 inline-block"></span>
              <span>Invoices Issued</span>
            </div>
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span className="w-3 h-3 rounded-full bg-amber-500 inline-block"></span>
              <span>Quotations Sent</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity List */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm overflow-hidden">
        <div className="flex justify-between items-center px-6 py-5 border-b border-slate-100 dark:border-slate-700/50">
          <h4 className="text-base font-bold text-slate-800 dark:text-white">Recent Documents</h4>
          <button 
            onClick={() => onNavigate('documents')}
            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 inline-flex items-center transition-all"
          >
            View All Documents <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
          {stats.recentDocs.length === 0 ? (
            <div className="p-8 text-center text-slate-400 dark:text-slate-500">
              No recent documents created. Click above to create one.
            </div>
          ) : (
            stats.recentDocs.map((doc: BusinessDocument) => (
              <div key={doc.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-700/10 transition-colors">
                <div className="flex items-start space-x-4">
                  <div className={`p-2.5 rounded-xl ${
                    doc.docType.includes('invoice') 
                      ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' 
                      : doc.docType === 'quotation' 
                      ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400' 
                      : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400'
                  }`}>
                    {doc.docType.includes('invoice') ? (
                      <FileSpreadsheet className="w-5 h-5" />
                    ) : doc.docType === 'quotation' ? (
                      <FileText className="w-5 h-5" />
                    ) : (
                      <Briefcase className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-800 dark:text-white">{doc.docNumber}</span>
                      <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">({doc.date})</span>
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{doc.customerName}</p>
                    <span className="inline-block text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded font-mono mt-1">
                      {doc.docType.toUpperCase().replace('_', ' ')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end space-x-6">
                  <div className="text-right">
                    <span className="text-base font-bold text-slate-800 dark:text-white">
                      {formatCurrency(doc.grandTotal)}
                    </span>
                    <div className="mt-1 flex justify-end">
                      {getStatusBadge(doc.paymentStatus || doc.jobStatus)}
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => onNavigate('documents', 'view', doc.id)}
                    className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-all"
                    title="View Document"
                  >
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
