import React, { useState, useEffect } from 'react';
import { db, generateNextDocNumber } from '../services/db';
import { 
  type Company, type Customer, type ProductService, 
  type BusinessDocument, type DocumentType, type UserRole, type PaymentStatus, type JobOrderStatus 
} from '../types';
import { Plus, Trash2, Check, Save, ArrowLeft } from 'lucide-react';

interface DocumentCreatorProps {
  userRole: UserRole;
  documentId: string | null; // null if creating a new one
  defaultType: DocumentType | null; // e.g. 'tax_invoice' or 'quotation'
  onBack: () => void;
  activeCompanyId: string;
}

export const DocumentCreator: React.FC<DocumentCreatorProps> = ({ 
  userRole, documentId, defaultType, onBack, activeCompanyId 
}) => {
  const [companies] = useState<Company[]>(db.getCompanies());
  const [customers] = useState<Customer[]>(db.getCustomers());
  const [catalogProducts] = useState<ProductService[]>(db.getProducts());

  const [companyId, setCompanyId] = useState(activeCompanyId);
  const [docType, setDocType] = useState<DocumentType>(defaultType || 'invoice');
  const [docNumber, setDocNumber] = useState('AUTO');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState('');
  const [validityDate, setValidityDate] = useState('');
  const [customerId, setCustomerId] = useState('');
  
  // Job Order fields
  const [projectName, setProjectName] = useState('');
  const [workDescription, setWorkDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [assignedStaff, setAssignedStaff] = useState('');
  const [materialsRequired, setMaterialsRequired] = useState('');
  const [jobStatus, setJobStatus] = useState<JobOrderStatus>('pending');
  
  // Invoice fields
  const [paymentTerms, setPaymentTerms] = useState('Net 30');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('unpaid');
  const [amountPaid, setAmountPaid] = useState(0);

  const [items, setItems] = useState<any[]>([]);
  const [termsAndConditions, setTermsAndConditions] = useState('');
  const [notes, setNotes] = useState('');
  
  // Loading an existing document for editing
  useEffect(() => {
    if (documentId) {
      const doc = db.getDocumentById(documentId);
      if (doc) {
        setCompanyId(doc.companyId);
        setDocType(doc.docType);
        setDocNumber(doc.docNumber);
        setDate(doc.date);
        setCustomerId(doc.customerId);
        setItems(doc.items);
        setTermsAndConditions(doc.termsAndConditions || '');
        setNotes(doc.notes || '');

        if (doc.docType.includes('invoice')) {
          setDueDate(doc.dueDate || '');
          setPaymentTerms(doc.paymentTerms || 'Net 30');
          setPaymentStatus(doc.paymentStatus || 'unpaid');
          setAmountPaid(doc.amountPaid || 0);
        } else if (doc.docType === 'quotation') {
          setValidityDate(doc.validityDate || '');
        } else if (doc.docType === 'job_order') {
          setProjectName(doc.projectName || '');
          setWorkDescription(doc.workDescription || '');
          setStartDate(doc.startDate || '');
          setEndDate(doc.endDate || '');
          setAssignedStaff(doc.assignedStaff || '');
          setMaterialsRequired(doc.materialsRequired || '');
          setJobStatus(doc.jobStatus || 'pending');
        }
      }
    } else {
      // New document default item row
      setItems([{ id: `item-0-${Date.now()}`, name: '', description: '', unit: 'Pcs', hsnCode: '', quantity: 1, rate: 0, discountPercentage: 0, gstPercentage: 18 }]);
      
      // Auto-populate invoice due dates
      const today = new Date();
      today.setDate(today.getDate() + 30);
      setDueDate(today.toISOString().split('T')[0]);
      
      // Auto-populate quote validity
      const quoteVal = new Date();
      quoteVal.setDate(quoteVal.getDate() + 15);
      setValidityDate(quoteVal.toISOString().split('T')[0]);
    }
  }, [documentId]);

  // Update document number series preview when company or docType changes
  useEffect(() => {
    if (!documentId) {
      const nextNum = generateNextDocNumber(companyId, docType as DocumentType);
      setDocNumber(`AUTO (${nextNum})`);
    }
  }, [companyId, docType, documentId]);

  // Handle Customer Selection
  const handleCustomerChange = (cid: string) => {
    setCustomerId(cid);
    // Autofill notes if any
    const cust = customers.find(c => c.id === cid);
    if (cust && cust.notes) {
      setNotes(prev => prev ? prev + '\n' + cust.notes : cust.notes || '');
    }
  };

  // Add item row
  const addItemRow = () => {
    setItems([
      ...items,
      { id: `item-${items.length}-${Date.now()}`, name: '', description: '', unit: 'Pcs', hsnCode: '', quantity: 1, rate: 0, discountPercentage: 0, gstPercentage: 18 }
    ]);
  };

  // Delete item row
  const deleteItemRow = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  // Update item field value
  const updateItemRow = (idx: number, field: string, value: any) => {
    const list = [...items];
    list[idx][field] = value;
    setItems(list);
  };

  // Auto-fill details when product catalog item is selected
  const handleProductSelect = (idx: number, pid: string) => {
    const prod = catalogProducts.find(p => p.id === pid);
    if (prod) {
      const list = [...items];
      list[idx] = {
        ...list[idx],
        productId: prod.id,
        name: prod.name,
        description: prod.description || '',
        unit: prod.unit,
        hsnCode: prod.hsnCode,
        rate: prod.sellingPrice,
        gstPercentage: prod.gstPercentage
      };
      setItems(list);
    }
  };

  // Core Math Calculations
  const company = companies.find(c => c.id === companyId) || companies[0];
  const customer = customers.find(c => c.id === customerId);
  const companyState = company.gstNumber ? company.gstNumber.substr(0, 2) : '09';
  const customerState = customer?.gstNumber ? customer.gstNumber.substr(0, 2) : companyState;
  
  const isTax = docType === 'tax_invoice' || docType === 'invoice' || docType === 'quotation';
  const calculations = db.recalculateDocument(items, isTax, companyState, customerState);

  // Validate and Save Document
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId) {
      alert('Please select a customer.');
      return;
    }
    if (items.length === 0) {
      alert('Please add at least one item.');
      return;
    }

    const currentDocNum = documentId ? docNumber : generateNextDocNumber(companyId, docType as DocumentType);


    const docToSave: BusinessDocument = {
      id: documentId || `doc-${Date.now()}`,
      docType,
      docNumber: currentDocNum,
      date,
      companyId,
      customerId,
      customerName: customer?.name || 'Unknown Client',
      customerDetails: customer || { id: 'anon', name: 'Anonymous', address: '', phone: '', email: '', createdAt: '' },
      items: calculations.processedItems,
      subTotal: calculations.subTotal,
      discountTotal: calculations.discountTotal,
      taxTotal: calculations.taxTotal,
      cgstTotal: calculations.cgstTotal,
      sgstTotal: calculations.sgstTotal,
      igstTotal: calculations.igstTotal,
      grandTotal: calculations.grandTotal,
      termsAndConditions,
      notes,
      
      // Role metadata
      createdBy: documentId ? (db.getDocumentById(documentId)?.createdBy || userRole) : userRole,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (docType.includes('invoice')) {
      docToSave.dueDate = dueDate;
      docToSave.paymentTerms = paymentTerms;
      docToSave.paymentStatus = paymentStatus;
      docToSave.amountPaid = paymentStatus === 'paid' ? calculations.grandTotal : paymentStatus === 'unpaid' ? 0 : amountPaid;
    } else if (docType === 'quotation') {
      docToSave.validityDate = validityDate;
    } else if (docType === 'job_order') {
      docToSave.projectName = projectName;
      docToSave.workDescription = workDescription;
      docToSave.startDate = startDate;
      docToSave.endDate = endDate;
      docToSave.assignedStaff = assignedStaff;
      docToSave.materialsRequired = materialsRequired;
      docToSave.jobStatus = jobStatus;
    }

    // Role Enforcement edit checks: Staff can only edit their own
    if (documentId) {
      const original = db.getDocumentById(documentId);
      if (original && userRole === 'staff' && original.createdBy !== 'staff') {
        alert('Access Denied: Staff members can only edit documents that they created.');
        return;
      }
    }

    db.saveDocument(docToSave);
    onBack();
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex justify-between items-center bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700/50">
        <div className="flex items-center space-x-3">
          <button 
            onClick={onBack}
            className="p-2 text-slate-400 hover:text-slate-655 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl md:text-2xl font-display font-bold text-slate-800 dark:text-white">
              {documentId ? `Edit Document: ${docNumber}` : 'Create Business Document'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Fill out document items, customer records, and verify GST taxes.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* Step 1: Base settings */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Doc Type Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Document Type *</label>
            <select
              value={docType}
              onChange={e => setDocType(e.target.value as DocumentType)}
              disabled={!!documentId}
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white font-medium"
            >
              <option value="tax_invoice">Tax Invoice (GST Active)</option>
              <option value="invoice">Standard Invoice</option>
              <option value="quotation">Quotation / Proposal</option>
              <option value="job_order">Job / Work Order</option>
            </select>
          </div>

          {/* Company Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Issuing Company *</label>
            <select
              value={companyId}
              onChange={e => setCompanyId(e.target.value)}
              disabled={!!documentId}
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white font-medium"
            >
              {companies.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Customer Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Customer / Client *</label>
            <select
              value={customerId}
              onChange={e => handleCustomerChange(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white font-medium"
            >
              <option value="">-- Select Customer --</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.companyName ? `(${c.companyName})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Document Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Document Date *</label>
            <input 
              type="date" required
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white"
            />
          </div>
        </div>

        {/* Step 2: Custom Document Type Details */}
        {docType.includes('invoice') && (
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-5">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Payment Terms</label>
              <input 
                type="text"
                value={paymentTerms}
                onChange={e => setPaymentTerms(e.target.value)}
                placeholder="Net 30, COD, Due on receipt"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Payment Due Date</label>
              <input 
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Payment Status</label>
              <select
                value={paymentStatus}
                onChange={e => setPaymentStatus(e.target.value as PaymentStatus)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white font-medium"
              >
                <option value="unpaid">Unpaid</option>
                <option value="partially_paid">Partially Paid</option>
                <option value="paid">Fully Paid</option>
                <option value="overdue">Overdue</option>
              </select>
            </div>
            {paymentStatus === 'partially_paid' && (
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Amount Paid (INR)</label>
                <input 
                  type="number" min="0" step="any"
                  value={amountPaid}
                  onChange={e => setAmountPaid(parseFloat(e.target.value) || 0)}
                  placeholder="25000"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white"
                />
              </div>
            )}
          </div>
        )}

        {docType === 'quotation' && (
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-5">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Validity Expiry Date</label>
              <input 
                type="date"
                value={validityDate}
                onChange={e => setValidityDate(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white"
              />
            </div>
          </div>
        )}

        {docType === 'job_order' && (
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm space-y-5">
            <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center">
              Job Order Specific Tracking Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Project Name</label>
                <input 
                  type="text"
                  value={projectName}
                  onChange={e => setProjectName(e.target.value)}
                  placeholder="AWS Cloud Architecture Upgrade"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Assigned Staff / Team</label>
                <input 
                  type="text"
                  value={assignedStaff}
                  onChange={e => setAssignedStaff(e.target.value)}
                  placeholder="Rahul Verma & Neha (DevOps)"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Job Status</label>
                <select
                  value={jobStatus}
                  onChange={e => setJobStatus(e.target.value as JobOrderStatus)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white font-medium"
                >
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Scheduled Start Date</label>
                <input 
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Scheduled End Date</label>
                <input 
                  type="date"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Detailed Work Description</label>
                <textarea rows={3}
                  value={workDescription}
                  onChange={e => setWorkDescription(e.target.value)}
                  placeholder="Detail scope specifications, setup milestones, and QA expectations..."
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Materials & Deliverables Required</label>
                <textarea rows={3}
                  value={materialsRequired}
                  onChange={e => setMaterialsRequired(e.target.value)}
                  placeholder="List software tools, license credentials, testing gear, or physical assets..."
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white resize-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Item Lists */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-700/50 pb-3">
            <h4 className="text-sm font-bold text-slate-800 dark:text-white">Document Line Items</h4>
            <button
              type="button"
              onClick={addItemRow}
              className="inline-flex items-center px-3 py-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4 mr-1.5" /> Add Row
            </button>
          </div>

          <div className="space-y-4">
            {items.map((item, idx) => (
              <div key={item.id} className="p-4 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-150 dark:border-slate-800 space-y-4">
                
                {/* Selector / Base inputs row */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  {/* Product quick autofill selection */}
                  <div className="md:col-span-4">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Catalog Autofill Lookups</label>
                    <select
                      value={item.productId || ''}
                      onChange={e => handleProductSelect(idx, e.target.value)}
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none dark:text-white"
                    >
                      <option value="">-- Choose Catalog Product (Auto fills fields) --</option>
                      {catalogProducts.map(p => (
                        <option key={p.id} value={p.id}>{p.name} ({formatCurrency(p.sellingPrice)})</option>
                      ))}
                    </select>
                  </div>

                  {/* Manual Title Override */}
                  <div className="md:col-span-5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Item Title / Service Line *</label>
                    <input 
                      type="text" required
                      value={item.name}
                      onChange={e => updateItemRow(idx, 'name', e.target.value)}
                      placeholder="e.g. Custom Wireframing Service"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none dark:text-white"
                    />
                  </div>

                  {/* HSN Code */}
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">HSN / SAC</label>
                    <input 
                      type="text"
                      value={item.hsnCode}
                      onChange={e => updateItemRow(idx, 'hsnCode', e.target.value)}
                      placeholder="e.g. 998311"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none dark:text-white"
                    />
                  </div>

                  {/* Delete row */}
                  <div className="md:col-span-1 flex items-end justify-center">
                    <button
                      type="button"
                      onClick={() => deleteItemRow(idx)}
                      disabled={items.length === 1}
                      className="p-2 text-slate-400 hover:text-red-650 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      title="Delete row"
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                    </button>
                  </div>
                </div>

                {/* Sub row: Description, prices, quantities */}
                <div className="grid grid-cols-2 md:grid-cols-12 gap-3.5 pt-1">
                  <div className="col-span-2 md:col-span-4">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Row Description / Subtext</label>
                    <input 
                      type="text"
                      value={item.description || ''}
                      onChange={e => updateItemRow(idx, 'description', e.target.value)}
                      placeholder="Line scope context detail..."
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none dark:text-white"
                    />
                  </div>

                  <div className="md:col-span-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Qty</label>
                    <input 
                      type="number" min="0.01" step="any" required
                      value={item.quantity}
                      onChange={e => updateItemRow(idx, 'quantity', parseFloat(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none dark:text-white"
                    />
                  </div>

                  <div className="md:col-span-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Days</label>
                    <input 
                      type="number" min="1" step="1"
                      value={item.days || ''}
                      onChange={e => updateItemRow(idx, 'days', e.target.value ? parseInt(e.target.value) : undefined)}
                      placeholder="-"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none dark:text-white"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Rate (INR) *</label>
                    <input 
                      type="number" min="0" step="any" required
                      value={item.rate || ''}
                      onChange={e => updateItemRow(idx, 'rate', parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none dark:text-white"
                    />
                  </div>

                  <div className="md:col-span-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Discount %</label>
                    <input 
                      type="number" min="0" max="100" step="any"
                      value={item.discountPercentage}
                      onChange={e => updateItemRow(idx, 'discountPercentage', parseFloat(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none dark:text-white"
                    />
                  </div>

                  <div className="md:col-span-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Unit</label>
                    <input 
                      type="text"
                      value={item.unit}
                      onChange={e => updateItemRow(idx, 'unit', e.target.value)}
                      placeholder="Pcs"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none dark:text-white"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">GST Tax %</label>
                    <select
                      value={item.gstPercentage}
                      onChange={e => updateItemRow(idx, 'gstPercentage', parseInt(e.target.value) || 0)}
                      disabled={!isTax}
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none dark:text-white font-semibold"
                    >
                      <option value="0">0%</option>
                      <option value="5">5%</option>
                      <option value="12">12%</option>
                      <option value="18">18%</option>
                      <option value="28">28%</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Step 4: Notes and Totals */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Notes and Terms T&C */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Terms & Conditions</label>
              <textarea rows={3}
                value={termsAndConditions}
                onChange={e => setTermsAndConditions(e.target.value)}
                placeholder="Specify delivery details, checking accounts, warranties, or payment policies..."
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Internal Remarks / Office Notes</label>
              <textarea rows={3}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Specify internal team instructions..."
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none dark:text-white resize-none"
              />
            </div>
          </div>

          {/* Totals Summary breakdown */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm space-y-4">
            <h4 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-750 pb-2">
              Financial Calculations Summary
            </h4>
            
            <div className="space-y-2 text-sm text-slate-650 dark:text-slate-350 font-medium">
              <div className="flex justify-between">
                <span>Items Sub Total:</span>
                <span className="font-bold text-slate-800 dark:text-white font-mono">{formatCurrency(calculations.subTotal)}</span>
              </div>
              
              {calculations.discountTotal > 0 && (
                <div className="flex justify-between text-green-600 dark:text-green-400">
                  <span>Discount Sub Total:</span>
                  <span className="font-bold font-mono">-{formatCurrency(calculations.discountTotal)}</span>
                </div>
              )}

              {/* GST Breakdown (CGST/SGST vs IGST) */}
              {isTax && calculations.taxTotal > 0 && (
                <div className="border-t border-dashed border-slate-150 dark:border-slate-750 py-2 my-2 space-y-1.5 text-xs">
                  {companyState === customerState ? (
                    <>
                      <div className="flex justify-between text-slate-500">
                        <span>Central GST (CGST Total):</span>
                        <span className="font-mono">{formatCurrency(calculations.cgstTotal)}</span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>State GST (SGST Total):</span>
                        <span className="font-mono">{formatCurrency(calculations.sgstTotal)}</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between text-slate-500">
                      <span>Integrated GST (IGST Total - Interstate):</span>
                      <span className="font-mono">{formatCurrency(calculations.igstTotal)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-semibold">
                    <span>Tax Sub Total:</span>
                    <span className="font-mono">{formatCurrency(calculations.taxTotal)}</span>
                  </div>
                </div>
              )}

              {/* Grand Total */}
              <div className="flex justify-between text-base font-bold text-slate-800 dark:text-white border-t-2 border-slate-100 dark:border-slate-700/60 pt-3">
                <span>Grand Net Total (INR):</span>
                <span className="text-lg text-blue-600 dark:text-blue-400 font-extrabold font-mono">
                  {formatCurrency(calculations.grandTotal)}
                </span>
              </div>

              {/* GSTIN Match Information Banner */}
              {isTax && customerId && (
                <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 text-xs font-semibold flex items-center space-x-2 text-slate-500 dark:text-slate-400 border border-slate-100 dark:border-slate-800">
                  <Check className="w-4.5 h-4.5 text-green-500 flex-shrink-0" />
                  <span>
                    {companyState === customerState 
                      ? `Intra-state routing detected (State Code ${companyState}). Apportioning CGST & SGST.` 
                      : `Inter-state routing detected (Seller ${companyState} vs Buyer ${customerState}). Apportioning IGST.`
                    }
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex justify-end space-x-3 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
          <button 
            type="button" 
            onClick={onBack}
            className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all"
          >
            Cancel
          </button>
          <button 
            type="submit"
            className="inline-flex items-center px-6 py-2.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-sm shadow-blue-500/15"
          >
            <Save className="w-4 h-4 mr-2" /> Save Document
          </button>
        </div>

      </form>
    </div>
  );
};
