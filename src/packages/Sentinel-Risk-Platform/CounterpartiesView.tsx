import React, { useEffect, useState, useCallback } from 'react';
import { EnhancedCounterparty, CounterpartyStatus } from './types';
import { apiService } from './services/api';
import { useTableData, usePagination, formatDate } from './hooks/useUtils';
import { Card, LoadingSpinner, Pagination, useToast, ConfirmationModal } from './components/Shared';
import { AddEditCounterpartyModal } from './components/Counterparty/CounterpartyModals';
import { OverviewTab, ContactsTab, AuditTab } from './components/Counterparty/CounterpartyTabs';
import { Search, Plus, Filter, MoreVertical, X, Eye, Edit2, Trash2 } from 'lucide-react';

const CounterpartiesView: React.FC = () => {
    const { addToast } = useToast();
    const [data, setData] = useState<EnhancedCounterparty[]>([]);
    const [loading, setLoading] = useState(true);
    
    // Modals state
    const [isAddOpen, setAddOpen] = useState(false);
    const [editId, setEditId] = useState<string | null>(null);
    const [detailId, setDetailId] = useState<string | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);

    const fetchData = useCallback(() => {
        setLoading(true);
        apiService.getCounterparties(undefined, 1, 1000)
            .then(res => res.success && res.data ? setData(res.data.counterparties) : addToast({type: 'error', message: 'Failed to load data'}))
            .finally(() => setLoading(false));
    }, [addToast]);

    useEffect(() => { fetchData(); }, [fetchData]);

    // Table hooks
    const { sortedData, searchTerm, handleSearch, handleSort, sortField, sortDirection } = useTableData<EnhancedCounterparty>(data, 'name');
    const { currentItems, currentPage, totalPages, goToPage, nextAPage, prevAPage, itemsPerPage, totalItems } = usePagination<EnhancedCounterparty>(sortedData, 8);

    const handleDelete = async () => {
        if (!deleteId) return;
        const res = await apiService.deleteCounterparty(deleteId);
        if (res.success) {
            setData(prev => prev.filter(c => c.id !== deleteId));
            addToast({ type: 'success', message: 'Counterparty deleted' });
        }
        setDeleteId(null);
    };

    return (
        <div className="h-full w-full p-4 md:p-8 overflow-y-auto custom-scrollbar">
            <Card title="Counterparty Management" className="h-full min-h-[600px]">
                {/* Toolbar */}
                <div className="p-4 border-b border-gray-700 flex flex-col md:flex-row gap-4 justify-between items-center bg-gray-800">
                    <div className="relative w-full md:w-96">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                        <input 
                            type="text" 
                            placeholder="Search counterparties..." 
                            value={searchTerm}
                            onChange={e => handleSearch(e.target.value)}
                            className="w-full bg-gray-900 border border-gray-600 rounded-lg pl-10 pr-4 py-2 text-sm text-gray-200 focus:ring-2 focus:ring-cyan-500/50 outline-none"
                        />
                    </div>
                    <button 
                        onClick={() => setAddOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-cyan-900/20"
                    >
                        <Plus size={16} /> Add Counterparty
                    </button>
                </div>

                {/* Table */}
                <div className="flex-grow overflow-x-auto">
                    {loading ? <LoadingSpinner /> : (
                        <table className="w-full text-sm text-left text-gray-400">
                            <thead className="text-xs text-gray-500 uppercase bg-gray-900/50 border-b border-gray-700 sticky top-0">
                                <tr>
                                    <th className="px-6 py-4 cursor-pointer hover:text-cyan-400" onClick={() => handleSort('name')}>Company Name {sortField === 'name' && (sortDirection === 'asc' ? '↑' : '↓')}</th>
                                    <th className="px-6 py-4 cursor-pointer hover:text-cyan-400" onClick={() => handleSort('industry')}>Industry {sortField === 'industry' && (sortDirection === 'asc' ? '↑' : '↓')}</th>
                                    <th className="px-6 py-4 cursor-pointer hover:text-cyan-400" onClick={() => handleSort('status')}>Status {sortField === 'status' && (sortDirection === 'asc' ? '↑' : '↓')}</th>
                                    <th className="px-6 py-4 cursor-pointer hover:text-cyan-400" onClick={() => handleSort('createdDate')}>Onboarded {sortField === 'createdDate' && (sortDirection === 'asc' ? '↑' : '↓')}</th>
                                    <th className="px-6 py-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {currentItems.map(cp => (
                                    <tr key={cp.id} className="hover:bg-gray-700/30 transition-colors group">
                                        <td className="px-6 py-4 font-medium text-white">{cp.name}</td>
                                        <td className="px-6 py-4">{cp.industry}</td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                                                cp.status === CounterpartyStatus.Active ? 'bg-green-900/30 text-green-400 border-green-800' :
                                                cp.status === CounterpartyStatus.PendingVerification ? 'bg-yellow-900/30 text-yellow-400 border-yellow-800' :
                                                'bg-red-900/30 text-red-400 border-red-800'
                                            }`}>
                                                {cp.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">{formatDate(cp.createdDate)}</td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button onClick={() => setDetailId(cp.id)} className="p-1.5 hover:bg-gray-700 rounded text-cyan-400" title="View Details"><Eye size={16} /></button>
                                                <button onClick={() => setEditId(cp.id)} className="p-1.5 hover:bg-gray-700 rounded text-blue-400" title="Edit"><Edit2 size={16} /></button>
                                                <button onClick={() => setDeleteId(cp.id)} className="p-1.5 hover:bg-gray-700 rounded text-red-400" title="Delete"><Trash2 size={16} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
                
                <Pagination 
                    currentPage={currentPage} 
                    totalPages={totalPages} 
                    goToPage={goToPage} 
                    next={nextAPage} 
                    prev={prevAPage} 
                    total={totalItems} 
                    pageSize={itemsPerPage} 
                />
            </Card>

            {/* Modals */}
            <AddEditCounterpartyModal 
                isOpen={isAddOpen || !!editId} 
                onClose={() => { setAddOpen(false); setEditId(null); }} 
                onSuccess={(cp) => { 
                    if (editId) setData(prev => prev.map(c => c.id === cp.id ? cp : c));
                    else setData(prev => [cp, ...prev]); 
                }}
                counterpartyId={editId}
            />

            <ConfirmationModal 
                isOpen={!!deleteId} 
                onClose={() => setDeleteId(null)} 
                onConfirm={handleDelete} 
                title="Confirm Deletion" 
                message="Are you sure you want to delete this counterparty? This action is logged and cannot be undone."
                isDestructive
            />

            {/* Detail View Modal (Inline implementation for focus) */}
            {detailId && (
                <DetailModal 
                    id={detailId} 
                    onClose={() => setDetailId(null)} 
                    data={data.find(c => c.id === detailId)!}
                />
            )}
        </div>
    );
};

const DetailModal: React.FC<{ id: string; onClose: () => void; data: EnhancedCounterparty }> = ({ id, onClose, data }) => {
    const [tab, setTab] = useState<'Overview' | 'Contacts' | 'Audit'>('Overview');
    
    // Safety check if data was deleted while modal open
    if (!data) return null;

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm p-4">
            <div className="bg-gray-800 rounded-xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col border border-gray-700 animate-fade-in">
                {/* Header */}
                <div className="px-6 py-4 border-b border-gray-700 flex justify-between items-center bg-gray-800 rounded-t-xl">
                    <div>
                        <h2 className="text-2xl font-bold text-white">{data.name}</h2>
                        <div className="text-sm text-gray-400 mt-1 flex gap-3">
                            <span>ID: <span className="font-mono text-gray-500">{data.id}</span></span>
                            <span className="text-gray-600">|</span>
                            <span className={data.status === 'Active' ? 'text-green-400' : 'text-yellow-400'}>{data.status}</span>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-700 rounded-full transition-colors"><X className="text-gray-400" /></button>
                </div>

                {/* Tabs */}
                <div className="px-6 border-b border-gray-700 flex gap-6">
                    {['Overview', 'Contacts', 'Audit'].map(t => (
                        <button 
                            key={t} 
                            onClick={() => setTab(t as any)}
                            className={`py-3 text-sm font-medium border-b-2 transition-colors ${tab === t ? 'border-cyan-500 text-cyan-500' : 'border-transparent text-gray-400 hover:text-gray-200'}`}
                        >
                            {t}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div className="flex-grow overflow-y-auto custom-scrollbar p-6 bg-gray-900/30">
                    {tab === 'Overview' && <OverviewTab cp={data} />}
                    {tab === 'Contacts' && <ContactsTab cp={data} />}
                    {tab === 'Audit' && <AuditTab cp={data} />}
                </div>
            </div>
        </div>
    );
};

export default CounterpartiesView;