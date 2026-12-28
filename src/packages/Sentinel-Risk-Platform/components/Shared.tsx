import React, { useRef } from 'react';
import { generateId } from '../services/api';
import { AlertTriangle, CheckCircle, Info, XCircle, X } from 'lucide-react';

// --- Toast System ---
export interface Toast {
    id: string;
    message: string;
    type: 'success' | 'error' | 'info' | 'warning';
    duration?: number;
}

type ToastContextType = { addToast: (toast: Omit<Toast, 'id'>) => void };
const ToastContext = React.createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<React.PropsWithChildren<{}>> = ({ children }) => {
    const [toasts, setToasts] = React.useState<Toast[]>([]);

    const addToast = React.useCallback((toast: Omit<Toast, 'id'>) => {
        const id = generateId();
        setToasts(prev => [...prev, { ...toast, id }]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), toast.duration || 4000);
    }, []);

    const removeToast = (id: string) => setToasts(prev => prev.filter(t => t.id !== id));

    return (
        <ToastContext.Provider value={{ addToast }}>
            {children}
            <div className="fixed bottom-4 right-4 z-[110] space-y-2 pointer-events-none">
                {toasts.map(toast => (
                    <div key={toast.id} className={`pointer-events-auto flex items-center p-4 rounded-lg shadow-lg text-white max-w-sm w-full animate-fade-in ${
                        toast.type === 'success' ? 'bg-green-600' :
                        toast.type === 'error' ? 'bg-red-600' :
                        toast.type === 'warning' ? 'bg-yellow-600' : 'bg-blue-600'
                    }`}>
                        <span className="mr-3">
                            {toast.type === 'success' && <CheckCircle size={20} />}
                            {toast.type === 'error' && <XCircle size={20} />}
                            {toast.type === 'warning' && <AlertTriangle size={20} />}
                            {toast.type === 'info' && <Info size={20} />}
                        </span>
                        <span className="flex-grow text-sm font-medium">{toast.message}</span>
                        <button onClick={() => removeToast(toast.id)} className="ml-3 hover:opacity-75"><X size={16}/></button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    const context = React.useContext(ToastContext);
    if (!context) throw new Error('useToast must be used within a ToastProvider');
    return context;
};

// --- Basic UI ---

export const Card: React.FC<{ title: string; children: React.ReactNode; className?: string }> = ({ title, children, className }) => (
    <div className={`bg-gray-800 rounded-xl border border-gray-700 shadow-2xl overflow-hidden flex flex-col ${className}`}>
        <div className="px-6 py-4 border-b border-gray-700 bg-gray-800/50 backdrop-blur-sm sticky top-0 z-10">
            <h2 className="text-xl font-bold text-gray-100 flex items-center gap-2">
                {title}
            </h2>
        </div>
        <div className="flex-grow flex flex-col relative">{children}</div>
    </div>
);

export const LoadingSpinner: React.FC = () => (
    <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-cyan-500"></div>
    </div>
);

export const ConfirmationModal: React.FC<{ isOpen: boolean; onClose: () => void; onConfirm: () => void; title: string; message: string; confirmText?: string; isDestructive?: boolean }> = 
    ({ isOpen, onClose, onConfirm, title, message, confirmText = 'Confirm', isDestructive }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100] backdrop-blur-sm p-4">
            <div className="bg-gray-800 rounded-xl shadow-2xl max-w-sm w-full border border-gray-600 animate-slide-in">
                <div className="p-5 border-b border-gray-700 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-white">{title}</h3>
                    <button onClick={onClose}><X className="text-gray-400 hover:text-white" /></button>
                </div>
                <div className="p-6 text-gray-300"><p>{message}</p></div>
                <div className="p-5 border-t border-gray-700 flex justify-end gap-3 bg-gray-800/50 rounded-b-xl">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm">Cancel</button>
                    <button onClick={onConfirm} className={`px-4 py-2 text-white rounded-lg text-sm font-medium ${isDestructive ? 'bg-red-600 hover:bg-red-700' : 'bg-cyan-600 hover:bg-cyan-700'}`}>{confirmText}</button>
                </div>
            </div>
        </div>
    );
};

// --- Form Components ---

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> { label: string; error?: string; }
export const FormInput: React.FC<InputProps> = ({ label, id, error, className, ...props }) => (
    <div className={`mb-4 ${className}`}>
        <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5 ml-0.5">{label}</label>
        <input id={id} name={id} {...props} className={`w-full bg-gray-900/50 border ${error ? 'border-red-500' : 'border-gray-600'} rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 outline-none transition-all duration-200 text-sm`} />
        {error && <p className="mt-1 text-xs text-red-400 flex items-center gap-1"><AlertTriangle size={10} /> {error}</p>}
    </div>
);

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> { label: string; error?: string; }
export const FormTextArea: React.FC<TextAreaProps> = ({ label, id, error, ...props }) => (
    <div className="mb-4">
        <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5 ml-0.5">{label}</label>
        <textarea id={id} name={id} rows={4} {...props} className={`w-full bg-gray-900/50 border ${error ? 'border-red-500' : 'border-gray-600'} rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 outline-none transition-all duration-200 text-sm`} />
        {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
);

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> { label: string; options: { value: string; label: string }[]; error?: string; }
export const FormSelect: React.FC<SelectProps> = ({ label, id, options, error, className, ...props }) => (
    <div className={`mb-4 ${className}`}>
        <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5 ml-0.5">{label}</label>
        <div className="relative">
            <select id={id} name={id} {...props} className={`w-full bg-gray-900/50 border ${error ? 'border-red-500' : 'border-gray-600'} rounded-lg px-3 py-2.5 text-white focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 outline-none transition-all duration-200 appearance-none text-sm`}>
                {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none text-gray-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
            </div>
        </div>
        {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
);

interface FileUploadProps extends React.InputHTMLAttributes<HTMLInputElement> { label: string; onFileChange: (files: FileList | null) => void; currentFileName?: string; error?: string; }
export const FormFileUpload: React.FC<FileUploadProps> = ({ label, id, onFileChange, currentFileName, error, ...props }) => {
    const inputRef = useRef<HTMLInputElement>(null);
    return (
        <div className="mb-4">
            <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5 ml-0.5">{label}</label>
            <div className="flex items-center space-x-3 bg-gray-900/50 border border-gray-600 rounded-lg p-2">
                <input id={id} name={id} type="file" ref={inputRef} onChange={(e) => onFileChange(e.target.files)} className="hidden" {...props} />
                <button type="button" onClick={() => inputRef.current?.click()} className="px-4 py-1.5 bg-gray-700 hover:bg-gray-600 text-white rounded-md text-sm transition-colors">Browse</button>
                <span className="text-gray-400 text-sm truncate max-w-xs italic">{currentFileName || 'No file selected'}</span>
            </div>
            {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
        </div>
    );
};

export const Pagination: React.FC<{ currentPage: number; totalPages: number; goToPage: (p: number) => void; next: () => void; prev: () => void; total: number; pageSize: number }> = ({ currentPage, totalPages, goToPage, next, prev, total, pageSize }) => {
    const start = total === 0 ? 0 : (currentPage - 1) * pageSize + 1;
    const end = Math.min(currentPage * pageSize, total);
    return (
        <div className="flex justify-between items-center py-4 px-6 border-t border-gray-700 bg-gray-800 text-sm">
            <span className="text-gray-400">Showing <span className="font-medium text-white">{start}-{end}</span> of <span className="font-medium text-white">{total}</span></span>
            <div className="flex items-center gap-1">
                <button onClick={prev} disabled={currentPage === 1} className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded disabled:opacity-50 transition-colors">Prev</button>
                <span className="px-2 text-gray-500">Page {currentPage} of {totalPages}</span>
                <button onClick={next} disabled={currentPage === totalPages || total === 0} className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded disabled:opacity-50 transition-colors">Next</button>
            </div>
        </div>
    );
};
