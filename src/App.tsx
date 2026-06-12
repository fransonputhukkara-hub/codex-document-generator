import { useState, useEffect } from 'react';
import { db, initializeDB } from './services/db';
import type { Company, BusinessDocument, UserRole, DocumentType } from './types';
import { Dashboard } from './components/Dashboard';
import { CompanyManager } from './components/CompanyManager';
import { CustomerManager } from './components/CustomerManager';
import { ProductCatalog } from './components/ProductCatalog';
import { TemplateEditor } from './components/TemplateEditor';
import { DocumentCreator } from './components/DocumentCreator';
import { DocumentViewer } from './components/DocumentViewer';
import { Reports } from './components/Reports';
import { CustomerPortal } from './components/CustomerPortal';

// Lucide React Icons
import { 
  LayoutDashboard, FileText, Building2, UserCircle, 
  Tag, Palette, FileSpreadsheet, Eye, Sun, Moon, 
  Plus, Search, Trash2, Edit2, ShieldCheck, Download, Upload 
} from 'lucide-react';

function App() {
  // Navigation / View states
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [activeView, setActiveView] = useState<'list' | 'create' | 'view' | 'edit' | 'portal'>('list');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [creatorDefaultType, setCreatorDefaultType] = useState<DocumentType | null>(null);

  // Role and settings simulation states
  const [userRole, setUserRole] = useState<UserRole>('admin');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [activeCompanyId, setActiveCompanyId] = useState<string>('all');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [documents, setDocuments] = useState<BusinessDocument[]>([]);

  // Search & Filter within documents list
  const [docSearchQuery, setDocSearchQuery] = useState('');
  const [docFilterType, setDocFilterType] = useState<'all' | 'quotation' | 'job_order' | 'invoice'>('all');

  // Load configuration from local storage
  useEffect(() => {
    initializeDB();
    setUserRole(db.getActiveRole());
    setCompanies(db.getCompanies());
    setDocuments(db.getDocuments());
    
    // Check local preferences
    const prefersDark = localStorage.getItem('bdm_theme') === 'dark';
    setDarkMode(prefersDark);
    if (prefersDark) {
      document.body.classList.add('dark');
    }
  }, []);

  // Update lists from DB
  const refreshDBState = () => {
    setCompanies(db.getCompanies());
    setDocuments(db.getDocuments());
  };

  // Toggle dark mode
  const toggleDarkMode = () => {
    const isDark = !darkMode;
    setDarkMode(isDark);
    localStorage.setItem('bdm_theme', isDark ? 'dark' : 'light');
    if (isDark) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  };

  // Toggle simulated User Roles
  const handleRoleChange = (role: UserRole) => {
    setUserRole(role);
    db.setActiveRole(role);
    // Reset view if role changes to Accountant and viewing quotes
    if (role === 'accountant' && activeTab === 'templates') {
      setActiveTab('dashboard');
    }
  };

  // Backup and Restore Actions
  const handleBackupExport = () => {
    const jsonStr = db.exportBackup();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `BDM_Backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleBackupImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        const success = db.importBackup(text);
        if (success) {
          alert('Backup database restored successfully!');
          refreshDBState();
          window.location.reload();
        } else {
          alert('Error: Invalid backup file.');
        }
      };
      reader.readAsText(file);
    }
  };

  // Navigate actions helper
  const navigateTo = (tab: string, view: 'list' | 'create' | 'view' | 'edit' | 'portal' = 'list', docId: string | null = null, docType: DocumentType | null = null) => {
    setActiveTab(tab);
    setActiveView(view);
    setSelectedDocId(docId);
    setCreatorDefaultType(docType);
    refreshDBState();
  };

  // Document management handlers
  const handleDocDelete = (id: string) => {
    if (userRole !== 'admin') {
      alert('Access Denied: Only Admins can delete documents.');
      return;
    }
    if (window.confirm('Are you sure you want to delete this document? This cannot be undone.')) {
      db.deleteDocument(id);
      refreshDBState();
    }
  };

  // Format currencies
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(val);
  };

  // Filter documents list based on company filter & search query
  const filteredDocuments = documents.filter(d => {
    // Company filter
    if (activeCompanyId !== 'all' && d.companyId !== activeCompanyId) return false;
    
    // Type filter
    if (docFilterType !== 'all') {
      if (docFilterType === 'invoice' && !(d.docType === 'invoice' || d.docType === 'tax_invoice')) return false;
      if (docFilterType === 'quotation' && d.docType !== 'quotation') return false;
      if (docFilterType === 'job_order' && d.docType !== 'job_order') return false;
    }

    // Search query
    const q = docSearchQuery.toLowerCase();
    return (
      d.docNumber.toLowerCase().includes(q) ||
      d.customerName.toLowerCase().includes(q) ||
      (d.projectName || '').toLowerCase().includes(q)
    );
  });

  // Role permissions checking helper
  const isAccountant = userRole === 'accountant';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-250 flex flex-col font-sans">
      
      {/* Simulation Controls Top-bar (No print style applied) */}
      <div className="bg-slate-800 text-slate-100 px-6 py-3 border-b border-slate-700 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs no-print select-none shadow-sm z-30">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-1 text-slate-400 font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-blue-500" />
            <span>Simulation Dashboard Panel</span>
          </div>
          <div className="w-[1px] h-4 bg-slate-700 hidden sm:block" />
          
          {/* Role selector */}
          <div className="flex items-center space-x-1 bg-slate-900 p-1 rounded-xl border border-slate-700">
            <span className="px-2 text-[10px] text-slate-400 font-bold uppercase">Role:</span>
            <button 
              onClick={() => handleRoleChange('admin')}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${
                userRole === 'admin' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Admin
            </button>
            <button 
              onClick={() => handleRoleChange('staff')}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${
                userRole === 'staff' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Staff
            </button>
            <button 
              onClick={() => handleRoleChange('accountant')}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${
                userRole === 'accountant' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Accountant
            </button>
          </div>
        </div>

        {/* Global branding workspace filters & backup actions */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Active Company Filter */}
          <div className="flex items-center space-x-1 bg-slate-900 p-1 rounded-xl border border-slate-700">
            <span className="px-2 text-[10px] text-slate-400 font-bold uppercase">Company Scope:</span>
            <select
              value={activeCompanyId}
              onChange={e => setActiveCompanyId(e.target.value)}
              className="bg-transparent text-white border-none focus:outline-none pr-6 font-semibold"
            >
              <option value="all">All Companies</option>
              {companies.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="w-[1px] h-4 bg-slate-700" />
          
          {/* Dark Mode toggle */}
          <button 
            onClick={toggleDarkMode}
            className="p-1.5 bg-slate-900 rounded-xl hover:bg-slate-700 border border-slate-700 text-slate-400 hover:text-slate-200"
            title="Toggle Theme"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Backup Utilities */}
          <button
            onClick={handleBackupExport}
            className="p-1.5 bg-slate-900 rounded-xl hover:bg-slate-700 border border-slate-700 text-slate-400 hover:text-slate-200 flex items-center space-x-1 font-bold"
            title="Download JSON Database Backup"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Backup</span>
          </button>

          <label 
            className="p-1.5 bg-slate-900 rounded-xl hover:bg-slate-700 border border-slate-700 text-slate-400 hover:text-slate-200 flex items-center space-x-1 font-bold cursor-pointer"
            title="Restore JSON Database Backup"
          >
            <Upload className="w-4 h-4" />
            <span className="hidden sm:inline">Restore</span>
            <input type="file" accept=".json" className="hidden" onChange={handleBackupImport} />
          </label>
        </div>
      </div>

      {/* Main SaaS Shell Frame */}
      <div className="flex-1 flex flex-row relative">
        
        {/* SIDEBAR NAVIGATION (No print style applied) */}
        {activeView !== 'portal' && (
          <aside className="w-64 bg-white dark:bg-slate-800 border-r border-slate-150 dark:border-slate-800 flex flex-col justify-between p-4 hidden md:flex no-print shadow-sm z-20">
            <div className="space-y-6">
              {/* Header Title branding */}
              <div className="flex items-center space-x-3 px-2 py-3 border-b border-slate-100 dark:border-slate-700/50">
                <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-500/20 font-display font-extrabold text-lg">
                  B
                </div>
                <div>
                  <h1 className="font-display font-bold text-slate-800 dark:text-white leading-tight">BDM Pro</h1>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Document SaaS</span>
                </div>
              </div>

              {/* Navigation Items links */}
              <nav className="space-y-1">
                <button
                  onClick={() => navigateTo('dashboard')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'dashboard' 
                      ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' 
                      : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900/40 hover:text-slate-700 dark:hover:text-slate-350'
                  }`}
                >
                  <LayoutDashboard className="w-4.5 h-4.5" />
                  <span>Overview Dashboard</span>
                </button>

                <button
                  onClick={() => navigateTo('documents')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'documents' 
                      ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' 
                      : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900/40 hover:text-slate-700 dark:hover:text-slate-355'
                  }`}
                >
                  <FileText className="w-4.5 h-4.5" />
                  <span>Manage Documents</span>
                </button>

                <button
                  onClick={() => navigateTo('companies')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'companies' 
                      ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' 
                      : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900/40 hover:text-slate-700 dark:hover:text-slate-355'
                  }`}
                >
                  <Building2 className="w-4.5 h-4.5" />
                  <span>Company Profiles</span>
                </button>

                <button
                  onClick={() => navigateTo('customers')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'customers' 
                      ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' 
                      : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900/40 hover:text-slate-700 dark:hover:text-slate-355'
                  }`}
                >
                  <UserCircle className="w-4.5 h-4.5" />
                  <span>Customer CRM</span>
                </button>

                <button
                  onClick={() => navigateTo('products')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'products' 
                      ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' 
                      : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900/40 hover:text-slate-700 dark:hover:text-slate-355'
                  }`}
                >
                  <Tag className="w-4.5 h-4.5" />
                  <span>Catalog Inventory</span>
                </button>

                {!isAccountant && (
                  <button
                    onClick={() => navigateTo('templates')}
                    className={`w-full flex items-center space-x-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                      activeTab === 'templates' 
                        ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' 
                        : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900/40 hover:text-slate-700 dark:hover:text-slate-355'
                    }`}
                  >
                    <Palette className="w-4.5 h-4.5" />
                    <span>Template Editor</span>
                  </button>
                )}

                <button
                  onClick={() => navigateTo('reports')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                    activeTab === 'reports' 
                      ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' 
                      : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900/40 hover:text-slate-700 dark:hover:text-slate-355'
                  }`}
                >
                  <FileSpreadsheet className="w-4.5 h-4.5" />
                  <span>Tax & Ledgers</span>
                </button>
              </nav>
            </div>

            {/* Bottom info footer block */}
            <div className="p-3 bg-slate-50 dark:bg-slate-900/30 rounded-xl border border-slate-100 dark:border-slate-800 text-xs text-slate-400 space-y-1">
              <p className="font-bold text-slate-600 dark:text-slate-300">BDM Pro Active Workspace</p>
              <p className="text-[10px]">C:\Users\user\.gemini\antigravity\scratch\business-document-manager-pro</p>
            </div>
          </aside>
        )}

        {/* VIEW MAIN CONTAINER */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto z-10 max-w-full">
          
          {/* Active view state Router logic */}
          {activeView === 'portal' && selectedDocId ? (
            /* Client portal simulator view */
            <CustomerPortal 
              documentId={selectedDocId} 
              onBack={() => navigateTo('documents', 'view', selectedDocId)} 
            />
          ) : activeView === 'view' && selectedDocId ? (
            /* View document */
            <DocumentViewer 
              documentId={selectedDocId} 
              userRole={userRole}
              onBack={() => navigateTo('documents')} 
              onEdit={(id) => navigateTo('documents', 'edit', id)}
              onNavigate={(t, v, id) => navigateTo(t, v, id)}
            />
          ) : activeView === 'create' || activeView === 'edit' ? (
            /* Edit or Create Document */
            <DocumentCreator 
              userRole={userRole} 
              documentId={selectedDocId}
              defaultType={creatorDefaultType}
              onBack={() => navigateTo('documents')}
              activeCompanyId={activeCompanyId === 'all' ? (companies[0]?.id || 'comp-1') : activeCompanyId}
            />
          ) : (
            /* Standard Listing Views */
            <>
              {activeTab === 'dashboard' && (
                <Dashboard 
                  onNavigate={(tab, view, id, docType) => navigateTo(tab, view, id, docType)} 
                  userRole={userRole} 
                />
              )}

              {activeTab === 'companies' && (
                <CompanyManager userRole={userRole} />
              )}

              {activeTab === 'customers' && (
                <CustomerManager userRole={userRole} />
              )}

              {activeTab === 'products' && (
                <ProductCatalog userRole={userRole} />
              )}

              {activeTab === 'templates' && !isAccountant && (
                <TemplateEditor currentCompanyId={activeCompanyId === 'all' ? (companies[0]?.id || 'comp-1') : activeCompanyId} />
              )}

              {activeTab === 'reports' && (
                <Reports onNavigate={(t, v, id) => navigateTo(t, v, id)} />
              )}

              {activeTab === 'documents' && (
                /* Documents Listing Tab */
                <div className="space-y-6">
                  {/* Top Header Card */}
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0 bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700/50">
                    <div>
                      <h2 className="text-2xl font-display font-bold text-slate-800 dark:text-white flex items-center">
                        <FileText className="w-6 h-6 mr-2 text-blue-600 dark:text-blue-400" />
                        Business Documents Directory
                      </h2>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Track quotes, coordinate job orders, issue invoices, and manage tax files.
                      </p>
                    </div>

                    {!isAccountant && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => navigateTo('documents', 'create', null, 'tax_invoice')}
                          className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-sm"
                        >
                          <Plus className="w-4 h-4 mr-1.5" /> Tax Invoice
                        </button>
                        <button
                          onClick={() => navigateTo('documents', 'create', null, 'invoice')}
                          className="inline-flex items-center px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition-all"
                        >
                          <Plus className="w-4 h-4 mr-1.5" /> Standard Invoice
                        </button>
                        <button
                          onClick={() => navigateTo('documents', 'create', null, 'quotation')}
                          className="inline-flex items-center px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-355 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition-all"
                        >
                          <Plus className="w-4 h-4 mr-1.5" /> Quotation
                        </button>
                        <button
                          onClick={() => navigateTo('documents', 'create', null, 'job_order')}
                          className="inline-flex items-center px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-355 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition-all"
                        >
                          <Plus className="w-4 h-4 mr-1.5" /> Job Order
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Filters & search panel */}
                  <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-700/50 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Tabs filtering */}
                    <div className="flex bg-slate-50 dark:bg-slate-900 p-1 rounded-xl border border-slate-100 dark:border-slate-800">
                      <button
                        onClick={() => setDocFilterType('all')}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                          docFilterType === 'all' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-450 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                      >
                        All Documents
                      </button>
                      <button
                        onClick={() => setDocFilterType('invoice')}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                          docFilterType === 'invoice' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-450 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                      >
                        Invoices
                      </button>
                      <button
                        onClick={() => setDocFilterType('quotation')}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                          docFilterType === 'quotation' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-450 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                      >
                        Quotations
                      </button>
                      <button
                        onClick={() => setDocFilterType('job_order')}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                          docFilterType === 'job_order' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-450 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                      >
                        Job Orders
                      </button>
                    </div>

                    {/* Search */}
                    <div className="flex items-center bg-slate-50 dark:bg-slate-900 px-3.5 py-2 rounded-xl border border-slate-150 dark:border-slate-800 flex-1 md:max-w-md">
                      <Search className="w-4.5 h-4.5 text-slate-400 mr-2" />
                      <input 
                        type="text"
                        value={docSearchQuery}
                        onChange={e => setDocSearchQuery(e.target.value)}
                        placeholder="Search document no, customer, project scope..."
                        className="w-full bg-transparent border-none text-xs focus:outline-none dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Document Grid directory */}
                  <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="border-b border-slate-100 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-900/40 text-slate-400 uppercase text-[10px] tracking-wider font-bold">
                            <th className="px-6 py-4">Document Details</th>
                            <th className="px-6 py-4">Company</th>
                            <th className="px-6 py-4">Customer</th>
                            <th className="px-6 py-4 text-right">Grand Total</th>
                            <th className="px-6 py-4 text-center">Status</th>
                            <th className="px-6 py-4 text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50 text-sm">
                          {filteredDocuments.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="px-6 py-8 text-center text-slate-450 dark:text-slate-500">
                                No business documents found matching your filter criteria.
                              </td>
                            </tr>
                          ) : (
                            filteredDocuments.map(doc => {
                              const activeCompany = companies.find(c => c.id === doc.companyId);
                              
                              // Badges
                              const getStatusColor = (val: string) => {
                                switch(val) {
                                  case 'paid': return 'bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-400';
                                  case 'partially_paid': return 'bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400';
                                  case 'unpaid': return 'bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400';
                                  case 'overdue': return 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300';
                                  case 'completed': return 'bg-green-150 text-green-800 dark:bg-green-950/30 dark:text-green-400';
                                  case 'in_progress': return 'bg-blue-50 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400';
                                  case 'approved': return 'bg-teal-50 text-teal-700 dark:bg-teal-950/20 dark:text-teal-400';
                                  case 'cancelled': return 'bg-gray-100 text-gray-700 dark:bg-gray-700/40 dark:text-gray-400';
                                  default: return 'bg-slate-50 text-slate-700';
                                }
                              };

                              return (
                                <tr key={doc.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10 transition-colors">
                                  <td className="px-6 py-4">
                                    <div className="flex items-center space-x-2">
                                      <span className="font-bold text-slate-800 dark:text-white font-mono">{doc.docNumber}</span>
                                      <span className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-350 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider scale-[0.9]">
                                        {doc.docType.toUpperCase().replace('_', ' ')}
                                      </span>
                                    </div>
                                    <div className="text-xs text-slate-400 mt-1 font-medium">Issued: {doc.date}</div>
                                  </td>
                                  
                                  <td className="px-6 py-4">
                                    <div className="font-semibold text-slate-700 dark:text-slate-300 truncate max-w-xs">{activeCompany?.name}</div>
                                  </td>

                                  <td className="px-6 py-4">
                                    <div className="font-semibold text-slate-700 dark:text-slate-300">{doc.customerName}</div>
                                    {doc.projectName && <span className="text-[10px] text-blue-600 dark:text-blue-450 font-bold block mt-0.5">Proj: {doc.projectName}</span>}
                                  </td>

                                  <td className="px-6 py-4 text-right font-bold text-slate-800 dark:text-white font-mono">
                                    {formatCurrency(doc.grandTotal)}
                                  </td>

                                  <td className="px-6 py-4 text-center">
                                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                                      getStatusColor(doc.paymentStatus || doc.jobStatus || 'pending')
                                    }`}>
                                      {doc.paymentStatus || doc.jobStatus || 'pending'}
                                    </span>
                                  </td>

                                  <td className="px-6 py-4 text-center">
                                    <div className="flex items-center justify-center space-x-1">
                                      <button
                                        onClick={() => navigateTo('documents', 'view', doc.id)}
                                        className="p-1.5 text-slate-400 hover:text-blue-650 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors"
                                        title="View Document Details"
                                      >
                                        <Eye className="w-4 h-4" />
                                      </button>
                                      
                                      {/* Only let creator or admins edit */}
                                      {(userRole === 'admin' || (userRole === 'staff' && doc.createdBy === 'staff')) && (
                                        <button
                                          onClick={() => navigateTo('documents', 'edit', doc.id)}
                                          className="p-1.5 text-slate-400 hover:text-blue-650 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors"
                                          title="Edit Document"
                                        >
                                          <Edit2 className="w-4 h-4" />
                                        </button>
                                      )}

                                      {userRole === 'admin' && (
                                        <button
                                          onClick={() => handleDocDelete(doc.id)}
                                          className="p-1.5 text-slate-400 hover:text-red-650 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-colors"
                                          title="Delete Document"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

        </main>
      </div>
    </div>
  );
}

export default App;
