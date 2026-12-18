import React, { useEffect, useState } from 'react';
import { EnhancedCounterparty, CounterpartyStatus } from '../../types';
import { apiService } from '../../services/api';
import { useForm } from '../../hooks/useUtils';
import { useToast, FormInput, FormSelect, FormTextArea, FormFileUpload, LoadingSpinner } from '../Shared';
import { X, Save } from 'lucide-react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (cp: EnhancedCounterparty) => void;
    counterpartyId?: string | null;
}

const INITIAL_STATE: Partial<EnhancedCounterparty> = {
    name: '', email: '', legalName: '', taxId: '', registrationNumber: '', industry: '', website: '', phone: '', notes: '', fax: '',
    address: { street: '', city: '', state: '', zipCode: '', country: '' },
    preferredPaymentTerms: 'Net 30', creditLimit: 0,
};

export const AddEditCounterpartyModal: React.FC<ModalProps> = ({ isOpen, onClose, onSuccess, counterpartyId }) => {
    const { addToast } = useToast();
    const isEdit = !!counterpartyId;
    const { formData, handleChange, handleFileUpload, resetForm, setFormData } = useForm<Partial<EnhancedCounterparty>>(INITIAL_STATE);
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (isOpen && isEdit && counterpartyId) {
            setFetching(true);
            apiService.getCounterpartyById(counterpartyId).then(res => {
                if (res.success && res.data) setFormData(res.data);
                else { addToast({ type: 'error', message: 'Failed to load data' }); onClose(); }
            }).finally(() => setFetching(false));
        } else if (!isOpen) {
            resetForm();
            setErrors({});
        }
    }, [isOpen, counterpartyId, isEdit]);

    const handleNestedChange = (parent: keyof EnhancedCounterparty, child: string, value: string) => {
        setFormData(prev => ({ ...prev, [parent]: { ...(prev[parent] as any), [child]: value } }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const newErrors: Record<string, string> = {};
        if (!formData.name) newErrors.name = 'Required';
        if (!formData.legalName) newErrors.legalName = 'Required';
        if (!formData.email) newErrors.email = 'Required';
        if (!formData.address?.country) newErrors['address.country'] = 'Required';

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        setLoading(true);
        try {
            const res = isEdit && counterpartyId 
                ? await apiService.updateCounterparty(counterpartyId, formData)
                : await apiService.addCounterparty(formData);
            
            if (res.success && res.data) {
                onSuccess(res.data);
                addToast({ type: 'success', message: `Counterparty ${isEdit ? 'updated' : 'added'} successfully` });
                onClose();
            } else throw new Error(res.error);
        } catch (err: any) {
            addToast({ type: 'error', message: err.message });
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm p-4">
            <div className="bg-gray-800 rounded-xl shadow-2xl w-full max-w-4xl border border-gray-700 flex flex-col max-h-[90vh]">
                <div className="p-5 border-b border-gray-700 flex justify-between items-center bg-gray-800 rounded-t-xl">
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        {isEdit ? 'Edit Counterparty' : 'Onboard New Counterparty'}
                    </h3>
                    <button onClick={onClose}><X className="text-gray-400 hover:text-white" /></button>
                </div>
                
                {fetching ? <div className="p-20"><LoadingSpinner /></div> : (
                    <form onSubmit={handleSubmit} className="flex-grow overflow-y-auto custom-scrollbar p-6">
                        <div className="grid grid-cols-12 gap-6">
                            <div className="col-span-12 md:col-span-6 space-y-4">
                                <h4 className="text-cyan-400 font-semibold text-sm uppercase tracking-wide border-b border-gray-700 pb-1 mb-4">Core Identity</h4>
                                <FormInput label="Company Name" id="name" value={formData.name || ''} onChange={handleChange} error={errors.name} />
                                <FormInput label="Legal Entity Name" id="legalName" value={formData.legalName || ''} onChange={handleChange} error={errors.legalName} />
                                <FormInput label="Industry" id="industry" value={formData.industry || ''} onChange={handleChange} />
                                <div className="grid grid-cols-2 gap-4">
                                    <FormInput label="Tax ID" id="taxId" value={formData.taxId || ''} onChange={handleChange} />
                                    <FormInput label="Reg. Number" id="registrationNumber" value={formData.registrationNumber || ''} onChange={handleChange} />
                                </div>
                            </div>
                            <div className="col-span-12 md:col-span-6 space-y-4">
                                <h4 className="text-cyan-400 font-semibold text-sm uppercase tracking-wide border-b border-gray-700 pb-1 mb-4">Contact Details</h4>
                                <FormInput label="Email Address" id="email" type="email" value={formData.email || ''} onChange={handleChange} error={errors.email} />
                                <FormInput label="Phone Number" id="phone" value={formData.phone || ''} onChange={handleChange} />
                                <FormInput label="Website URL" id="website" value={formData.website || ''} onChange={handleChange} />
                                <FormInput label="Fax" id="fax" value={formData.fax || ''} onChange={handleChange} />
                            </div>
                            
                            <div className="col-span-12 md:col-span-12 space-y-4 mt-2">
                                <h4 className="text-cyan-400 font-semibold text-sm uppercase tracking-wide border-b border-gray-700 pb-1 mb-4">Address Information</h4>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <FormInput label="Street" id="address.street" value={formData.address?.street || ''} onChange={e => handleNestedChange('address', 'street', e.target.value)} className="md:col-span-3" />
                                    <FormInput label="City" id="address.city" value={formData.address?.city || ''} onChange={e => handleNestedChange('address', 'city', e.target.value)} />
                                    <FormInput label="State/Province" id="address.state" value={formData.address?.state || ''} onChange={e => handleNestedChange('address', 'state', e.target.value)} />
                                    <FormInput label="Zip Code" id="address.zipCode" value={formData.address?.zipCode || ''} onChange={e => handleNestedChange('address', 'zipCode', e.target.value)} />
                                    <FormInput label="Country" id="address.country" value={formData.address?.country || ''} onChange={e => handleNestedChange('address', 'country', e.target.value)} error={errors['address.country']} />
                                </div>
                            </div>

                            <div className="col-span-12 space-y-4 mt-2">
                                <h4 className="text-cyan-400 font-semibold text-sm uppercase tracking-wide border-b border-gray-700 pb-1 mb-4">Financial Configuration</h4>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <FormSelect label="Payment Terms" id="preferredPaymentTerms" options={['Net 30', 'Net 60', 'Net 90', 'Due on Receipt'].map(v => ({ value: v, label: v }))} value={formData.preferredPaymentTerms} onChange={handleChange} />
                                    <FormInput label="Credit Limit ($)" id="creditLimit" type="number" value={formData.creditLimit || ''} onChange={handleChange} />
                                </div>
                                <FormTextArea label="Internal Notes" id="notes" value={formData.notes || ''} onChange={handleChange} />
                                {!isEdit && <FormFileUpload label="Initial Agreement" id="initialDoc" onFileChange={f => handleFileUpload('initialDoc', f)} />}
                            </div>
                        </div>
                    </form>
                )}

                <div className="p-5 border-t border-gray-700 flex justify-end gap-3 bg-gray-800 rounded-b-xl">
                    <button type="button" onClick={onClose} className="px-5 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors">Cancel</button>
                    <button onClick={handleSubmit} disabled={loading} className="px-5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
                        {loading ? 'Saving...' : <><Save size={16} /> Save Counterparty</>}
                    </button>
                </div>
            </div>
        </div>
    );
};
