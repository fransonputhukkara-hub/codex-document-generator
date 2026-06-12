import React, { useState } from 'react';
import { db } from '../services/db';
import type { BusinessDocument, Company, Letterhead, DocumentTemplate } from '../types';

import { 
  ShieldCheck, CreditCard, CheckCircle2, PenTool 
} from 'lucide-react';

interface CustomerPortalProps {
  documentId: string;
  onBack: () => void;
}

export const CustomerPortal: React.FC<CustomerPortalProps> = ({ documentId, onBack }) => {
  const [doc, setDoc] = useState<BusinessDocument | undefined>(db.getDocumentById(documentId));
  const [companies] = useState<Company[]>(db.getCompanies());
  const [templates] = useState<DocumentTemplate[]>(db.getTemplates());
  const [letterheads] = useState<Letterhead[]>(db.getLetterheads());

  // Simulation states
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  
  const [isApproving, setIsApproving] = useState(false);
  const [approvalCompleted, setApprovalCompleted] = useState(false);

  if (!doc) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border">
        Shared portal document link expired or is invalid.
      </div>
    );
  }

  const activeCompany = companies.find(c => c.id === doc.companyId) || companies[0];
  const activeTemplate = templates.find(t => t.companyId === doc.companyId && t.isDefault) || templates[0];
  const activeLetterhead = letterheads.find(l => l.companyId === doc.companyId) || letterheads[0];

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(val);
  };

  // Mock Payment Flow
  const handleMockPay = () => {
    setIsProcessingPayment(true);
    setTimeout(() => {
      const updatedDoc = {
        ...doc,
        paymentStatus: 'paid' as any,
        amountPaid: doc.grandTotal
      };
      db.saveDocument(updatedDoc);
      setDoc(updatedDoc);
      setIsProcessingPayment(false);
    }, 1500);
  };

  // Mock Quote Sign-off Approval
  const handleMockApprove = () => {
    setIsApproving(true);
    setTimeout(() => {
      // If Job Order, set status to Approved
      // If Quotation, mark as approved
      const updatedDoc = { ...doc };
      if (doc.docType === 'job_order') {
        updatedDoc.jobStatus = 'approved' as any;
      } else if (doc.docType === 'quotation') {
        updatedDoc.notes = (doc.notes || '') + '\n[Client Approved digitally via portal]';
      }
      db.saveDocument(updatedDoc);
      setDoc(updatedDoc);
      setIsApproving(false);
      setApprovalCompleted(true);
    }, 1200);
  };

  const isQuote = doc.docType === 'quotation';
  const isJob = doc.docType === 'job_order';
  const isInvoice = doc.docType.includes('invoice');

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 pb-12 font-sans antialiased text-slate-800 dark:text-slate-200">
      
      {/* Top Banner indicating Simulation */}
      <div className="bg-blue-600 text-white px-6 py-4 text-center text-sm font-semibold flex items-center justify-between no-print shadow-md">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-5 h-5 text-blue-200" />
          <span><b>Customer Portal Simulator:</b> This is the customer-facing checkout link for invoice {doc.docNumber}.</span>
        </div>
        <button 
          onClick={onBack}
          className="px-3 py-1 bg-white/20 hover:bg-white/35 rounded-lg text-xs font-bold transition-all text-white"
        >
          Exit Portal View
        </button>
      </div>

      <div className="max-w-5xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Side: A4 Preview Box */}
        <div className="lg:col-span-8 flex justify-center">
          <div className="w-full bg-white dark:bg-slate-950 p-12 shadow-lg border border-slate-200 dark:border-slate-850 rounded relative font-inter">
            {/* Template Header layout */}
            {activeTemplate.showHeader && activeLetterhead.showHeader && (
              <div className="flex items-center justify-between pb-6 border-b-2 border-slate-200 dark:border-slate-800">
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 bg-slate-100 dark:bg-slate-900 rounded-xl flex items-center justify-center p-1">
                    {activeCompany.logoUrl ? (
                      <img src={activeCompany.logoUrl} className="max-h-full max-w-full object-contain" alt="Logo" />
                    ) : (
                      <span className="text-xs font-bold text-slate-400 font-display">Logo</span>
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">{activeCompany.name}</h4>
                    <p className="text-xs text-slate-500 max-w-xs">{activeCompany.address}</p>
                  </div>
                </div>
                
                <div className="text-right text-xs">
                  <p className="font-semibold">Email: {activeCompany.email}</p>
                  <p className="font-semibold text-slate-500">GSTIN: {activeCompany.gstNumber || 'N/A'}</p>
                </div>
              </div>
            )}

            {/* Document metadata info */}
            <div className="grid grid-cols-2 gap-4 text-xs pt-6 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-slate-400 font-bold block mb-1">BILLED TO:</span>
                <p className="font-bold text-slate-900 dark:text-white">{doc.customerDetails.name}</p>
                {doc.customerDetails.companyName && <p className="text-blue-600 dark:text-blue-400">{doc.customerDetails.companyName}</p>}
                <p className="max-w-xs text-slate-500">{doc.customerDetails.address}</p>
              </div>

              <div className="text-right space-y-1">
                <h3 className="text-base font-extrabold uppercase text-blue-600 dark:text-blue-400 font-display">
                  {doc.docType.toUpperCase().replace('_', ' ')}
                </h3>
                <p><span className="text-slate-400">Number:</span> <span className="font-bold font-mono">{doc.docNumber}</span></p>
                <p><span className="text-slate-400">Date:</span> {doc.date}</p>
                {isInvoice && doc.dueDate && <p><span className="text-slate-400">Due Date:</span> <span className="font-semibold text-red-600">{doc.dueDate}</span></p>}
                {isQuote && doc.validityDate && <p><span className="text-slate-400">Validity:</span> {doc.validityDate}</p>}
              </div>
            </div>

            {/* Items table */}
            <div className="py-6">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/60 font-bold text-slate-400 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                    <th className="p-3">Description</th>
                    <th className="p-3 text-right">Qty</th>
                    <th className="p-3 text-right">Rate</th>
                    <th className="p-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {doc.items.map(item => (
                    <tr key={item.id} className="text-slate-650 dark:text-slate-300">
                      <td className="p-3">
                        <span className="font-bold text-slate-900 dark:text-white block">{item.name}</span>
                        {item.description && <span className="text-[10px] text-slate-400 block mt-0.5">{item.description}</span>}
                      </td>
                      <td className="p-3 text-right">{item.quantity} {item.unit}</td>
                      <td className="p-3 text-right font-mono">{formatCurrency(item.rate)}</td>
                      <td className="p-3 text-right font-bold font-mono">{formatCurrency(item.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Summary */}
            <div className="grid grid-cols-12 gap-4 text-xs pt-4 border-t border-slate-150 dark:border-slate-800">
              <div className="col-span-7">
                {isInvoice && activeCompany.bankDetails.bankName && (
                  <div className="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-xl space-y-0.5 text-[10px] text-slate-500 max-w-sm">
                    <p className="font-bold text-slate-700 dark:text-slate-350">PAYMENT REMITTANCE BANK DETAILS:</p>
                    <p><span className="text-slate-400">Bank:</span> {activeCompany.bankDetails.bankName}</p>
                    <p><span className="text-slate-400">Account:</span> {activeCompany.bankDetails.accountNumber}</p>
                    <p><span className="text-slate-400">IFSC:</span> {activeCompany.bankDetails.ifscCode}</p>
                  </div>
                )}
              </div>

              <div className="col-span-5 text-right font-medium space-y-1.5">
                <p><span className="text-slate-400">Gross Subtotal:</span> {formatCurrency(doc.subTotal)}</p>
                {doc.taxTotal > 0 && <p><span className="text-slate-400">GST Taxes:</span> {formatCurrency(doc.taxTotal)}</p>}
                <p className="text-base font-bold text-slate-900 dark:text-white border-t border-slate-200 dark:border-slate-800 pt-1.5">
                  Grand Total: <span className="text-blue-600 dark:text-blue-450">{formatCurrency(doc.grandTotal)}</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Checkout controls */}
        <div className="lg:col-span-4 space-y-6 no-print">
          
          {/* Action Details Card */}
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm space-y-4">
            <h3 className="font-bold text-lg text-slate-800 dark:text-white border-b pb-2">Portal Actions</h3>
            
            {isInvoice && (
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl">
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Payment Due Balance</span>
                  <div className="text-2xl font-extrabold font-mono text-slate-850 dark:text-white mt-1">
                    {doc.paymentStatus === 'paid' ? formatCurrency(0) : formatCurrency(doc.grandTotal)}
                  </div>
                  <span className="inline-block text-[10px] mt-2 font-semibold">
                    Payment Status: 
                    <span className={`ml-1 font-bold ${
                      doc.paymentStatus === 'paid' ? 'text-green-600' : 'text-amber-600'
                    }`}>
                      {doc.paymentStatus?.toUpperCase()}
                    </span>
                  </span>
                </div>

                {doc.paymentStatus !== 'paid' ? (
                  <button
                    onClick={handleMockPay}
                    disabled={isProcessingPayment}
                    className="w-full inline-flex items-center justify-center px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-sm shadow-blue-500/10 disabled:opacity-50"
                  >
                    <CreditCard className="w-5 h-5 mr-2" /> 
                    {isProcessingPayment ? 'Processing Mock Clearance...' : 'Clear Invoice (Mock Pay)'}
                  </button>
                ) : (
                  <div className="p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900 rounded-xl text-green-800 dark:text-green-400 text-sm font-semibold flex items-center space-x-2">
                    <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                    <span>Invoice Fully Cleared. Receipt generated.</span>
                  </div>
                )}
              </div>
            )}

            {(isQuote || isJob) && (
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl text-xs space-y-1 text-slate-500">
                  <p className="font-bold text-slate-700 dark:text-slate-350">DIGITAL DEPOSIT SIGN-OFF</p>
                  <p>Accept terms, authorize the work order descriptions, and digitally submit seal signages.</p>
                </div>

                {/* Approve/Sign check */}
                {(!isJob || doc.jobStatus === 'pending') && !approvalCompleted ? (
                  <button
                    onClick={handleMockApprove}
                    disabled={isApproving}
                    className="w-full inline-flex items-center justify-center px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all disabled:opacity-50"
                  >
                    <PenTool className="w-5 h-5 mr-2" /> 
                    {isApproving ? 'Submitting Signature...' : 'Sign & Approve Document'}
                  </button>
                ) : (
                  <div className="p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900 rounded-xl text-green-800 dark:text-green-400 text-sm font-semibold flex items-center space-x-2">
                    <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                    <span>Digitally Signed & Approved by Client.</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Customer Help support */}
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm text-xs space-y-2 text-slate-500">
            <p className="font-bold text-slate-700 dark:text-slate-350">Need Help Regarding Billing?</p>
            <p>Please contact the issuer directly at <b>{activeCompany.phone}</b> or email accounts department at <b>{activeCompany.email}</b> referencing invoice {doc.docNumber}.</p>
          </div>
        </div>

      </div>

    </div>
  );
};
