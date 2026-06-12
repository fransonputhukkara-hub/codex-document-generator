import React, { useState } from 'react';
import { db } from '../services/db';
import type { Customer, UserRole } from '../types';
import { Plus, Search, User, Trash2, Edit2, X } from 'lucide-react';

interface CustomerManagerProps {
  userRole: UserRole;
}

export const CustomerManager: React.FC<CustomerManagerProps> = ({ userRole }) => {
  const [customers, setCustomers] = useState<Customer[]>(db.getCustomers());
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [currentCustomer, setCurrentCustomer] = useState<Customer | null>(null);

  const canEdit = userRole !== 'accountant';

  const handleEdit = (cust: Customer) => {
    if (!canEdit) return;
    setCurrentCustomer({ ...cust });
    setIsEditing(true);
  };

  const handleCreate = () => {
    if (!canEdit) return;
    setCurrentCustomer({
      id: `cust-${Date.now()}`,
      name: '',
      companyName: '',
      address: '',
      phone: '',
      email: '',
      gstNumber: '',
      notes: '',
      createdAt: new Date().toISOString()
    });
    setIsEditing(true);
  };

  const handleDelete = (id: string) => {
    if (userRole !== 'admin') {
      alert('Only admins can delete customers.');
      return;
    }
    if (window.confirm('Are you sure you want to delete this customer? This will remove them from the directory.')) {
      db.deleteCustomer(id);
      setCustomers(db.getCustomers());
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentCustomer) {
      db.saveCustomer(currentCustomer);
      setCustomers(db.getCustomers());
      setIsEditing(false);
      setCurrentCustomer(null);
    }
  };

  // Filter clients based on query
  const filteredCustomers = customers.filter(c => {
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      (c.companyName || '').toLowerCase().includes(q) ||
      (c.gstNumber || '').toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0 bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700/50">
        <div>
          <h2 className="text-2xl font-display font-bold text-slate-800 dark:text-white flex items-center">
            <User className="w-6 h-6 mr-2 text-blue-600 dark:text-blue-400" />
            Customer Directory
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Store and manage billing addresses, company contacts, and GST credentials.
          </p>
        </div>

        {canEdit && !isEditing && (
          <button
            onClick={handleCreate}
            className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-sm"
          >
            <Plus className="w-4 h-4 mr-2" /> Add Customer
          </button>
        )}
      </div>

      {isEditing && currentCustomer ? (
        /* Edit / Create Form */
        <form onSubmit={handleSave} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-850 flex justify-between items-center">
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
              {currentCustomer.name ? `Edit Customer: ${currentCustomer.name}` : 'Add New Customer'}
            </h3>
            <button 
              type="button" 
              onClick={() => { setIsEditing(false); setCurrentCustomer(null); }}
              className="p-1 text-slate-400 hover:text-slate-650 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Customer Full Name *</label>
              <input 
                type="text" required
                value={currentCustomer.name}
                onChange={e => setCurrentCustomer({ ...currentCustomer, name: e.target.value })}
                placeholder="John Doe"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>


            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Company Name</label>
              <input 
                type="text"
                value={currentCustomer.companyName || ''}
                onChange={e => setCurrentCustomer({ ...currentCustomer, companyName: e.target.value })}
                placeholder="Acme Corporates Ltd"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Email Address *</label>
              <input 
                type="email" required
                value={currentCustomer.email}
                onChange={e => setCurrentCustomer({ ...currentCustomer, email: e.target.value })}
                placeholder="contact@acme.com"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Phone Number *</label>
              <input 
                type="text" required
                value={currentCustomer.phone}
                onChange={e => setCurrentCustomer({ ...currentCustomer, phone: e.target.value })}
                placeholder="+91 99887 76655"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">GSTIN (Optional)</label>
              <input 
                type="text"
                value={currentCustomer.gstNumber || ''}
                onChange={e => setCurrentCustomer({ ...currentCustomer, gstNumber: e.target.value.toUpperCase() })}
                placeholder="27ACME1234A1Z5"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Address *</label>
              <textarea required rows={2}
                value={currentCustomer.address}
                onChange={e => setCurrentCustomer({ ...currentCustomer, address: e.target.value })}
                placeholder="Floor 4, Block C, Commerce Towers, Mumbai, MH"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Notes</label>
              <textarea rows={2}
                value={currentCustomer.notes || ''}
                onChange={e => setCurrentCustomer({ ...currentCustomer, notes: e.target.value })}
                placeholder="Any special remarks or payment instructions..."
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none"
              />
            </div>
          </div>

          <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-850 flex justify-end space-x-3">
            <button 
              type="button" 
              onClick={() => { setIsEditing(false); setCurrentCustomer(null); }}
              className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-sm"
            >
              Save Customer Details
            </button>
          </div>
        </form>
      ) : (
        /* Customers List Screen */
        <div className="space-y-4">
          {/* Search bar */}
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-700/50 shadow-sm flex items-center">
            <Search className="w-5 h-5 text-slate-400 mr-3" />
            <input 
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by client name, email, company, phone, GSTIN..."
              className="w-full bg-transparent border-none text-sm focus:outline-none dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCustomers.length === 0 ? (
              <div className="col-span-2 p-8 text-center text-slate-400 dark:text-slate-500">
                No customers found matching your search.
              </div>
            ) : (
              filteredCustomers.map(cust => (
                <div key={cust.id} className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-white">{cust.name}</h3>
                        {cust.companyName && (
                          <p className="text-xs text-blue-600 dark:text-blue-400 font-medium mt-0.5">{cust.companyName}</p>
                        )}
                      </div>
                      
                      {cust.gstNumber ? (
                        <span className="text-[10px] font-mono font-bold bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-400 px-2 py-0.5 rounded">
                          GST: {cust.gstNumber}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold bg-slate-100 text-slate-500 dark:bg-slate-700/50 dark:text-slate-400 px-2 py-0.5 rounded">
                          Non-Registered
                        </span>
                      )}
                    </div>

                    <div className="mt-4 space-y-2 text-xs text-slate-500 dark:text-slate-400">
                      <p className="flex items-start">
                        <span className="font-semibold w-14 uppercase tracking-wider text-[9px] mt-0.5">Address:</span>
                        <span className="flex-1 text-slate-700 dark:text-slate-300">{cust.address}</span>
                      </p>
                      <p className="flex items-center">
                        <span className="font-semibold w-14 uppercase tracking-wider text-[9px]">Phone:</span>
                        <span className="text-slate-700 dark:text-slate-300">{cust.phone}</span>
                      </p>
                      <p className="flex items-center">
                        <span className="font-semibold w-14 uppercase tracking-wider text-[9px]">Email:</span>
                        <span className="text-slate-700 dark:text-slate-300 font-medium">{cust.email}</span>
                      </p>
                    </div>

                    {cust.notes && (
                      <div className="mt-3 p-2.5 bg-slate-50 dark:bg-slate-900/30 rounded-xl text-[11px] text-slate-400 italic">
                        Note: {cust.notes}
                      </div>
                    )}
                  </div>

                  {canEdit && (
                    <div className="flex justify-end space-x-2 border-t border-slate-550/10 dark:border-slate-700/50 pt-3 mt-4">
                      {userRole === 'admin' && (
                        <button 
                          onClick={() => handleDelete(cust.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-colors"
                          title="Delete client"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleEdit(cust)}
                        className="px-3 py-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-all flex items-center"
                      >
                        <Edit2 className="w-3.5 h-3.5 mr-1" /> Edit Client
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
