import React, { useState, useCallback, useMemo, useEffect } from 'react';

// --- Utils ---

export const formatDate = (dateString: string | Date, options?: Intl.DateTimeFormatOptions): string => {
    if (!dateString) return 'N/A';
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    if (isNaN(date.getTime())) return 'Invalid Date';
    return date.toLocaleDateString('en-US', options || { year: 'numeric', month: 'short', day: 'numeric' });
};

export const formatDateTime = (dateString: string | Date): string => {
    if (!dateString) return 'N/A';
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    if (isNaN(date.getTime())) return 'Invalid Date';
    return date.toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

// --- Hooks ---

export function useForm<T extends Record<string, any>>(initialState: T) {
    const [formData, setFormData] = useState<T>(initialState);

    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        // Handle checkbox special case if needed, but simplistic here
        const checked = (e.target as HTMLInputElement).checked;

        setFormData(prev => {
            const keys = name.split('.');
            if (keys.length > 1) {
                let current: any = { ...prev };
                let currentLevel = current;
                for (let i = 0; i < keys.length - 1; i++) {
                    currentLevel[keys[i]] = { ...(currentLevel[keys[i]] || {}) };
                    currentLevel = currentLevel[keys[i]];
                }
                currentLevel[keys[keys.length - 1]] = type === 'checkbox' ? checked : value;
                return current;
            }

            return {
                ...prev,
                [name]: type === 'checkbox' ? checked : value,
            };
        });
    }, []);

    const handleFileUpload = useCallback((name: string, files: FileList | null) => {
        if (files && files.length > 0) {
            setFormData(prev => ({
                ...prev,
                [name]: files[0].name,
            }));
        }
    }, []);

    const resetForm = useCallback(() => setFormData(initialState), [initialState]);

    return { formData, setFormData, handleChange, handleFileUpload, resetForm };
}

export function usePagination<T>(items: T[], itemsPerPage: number = 10) {
    const [currentPage, setCurrentPage] = useState(1);
    const totalPages = Math.ceil(items.length / itemsPerPage);

    const currentItems = items.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const goToPage = useCallback((page: number) => {
        if (page > 0 && page <= totalPages) {
            setCurrentPage(page);
        }
    }, [totalPages]);

    const nextAPage = useCallback(() => goToPage(currentPage + 1), [currentPage, goToPage]);
    const prevAPage = useCallback(() => goToPage(currentPage - 1), [currentPage, goToPage]);

    useEffect(() => {
        setCurrentPage(1);
    }, [items]);

    return {
        currentItems,
        currentPage,
        totalPages,
        goToPage,
        nextAPage,
        prevAPage,
        itemsPerPage,
        totalItems: items.length,
    };
}

export function useTableData<T extends Record<string, any>>(data: T[], defaultSortField: keyof T, defaultSortDirection: 'asc' | 'desc' = 'asc') {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterField, setFilterField] = useState<string>('');
    const [filterValue, setFilterValue] = useState<string>('');
    const [sortField, setSortField] = useState<keyof T>(defaultSortField);
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(defaultSortDirection);

    const filteredData = useMemo(() => {
        let result = data;
        if (searchTerm) {
            const lowerCaseSearchTerm = searchTerm.toLowerCase();
            result = result.filter(item =>
                Object.values(item).some(val =>
                    String(val).toLowerCase().includes(lowerCaseSearchTerm)
                )
            );
        }
        if (filterField && filterValue) {
            const lowerCaseFilterValue = filterValue.toLowerCase();
            result = result.filter(item =>
                String(item[filterField]).toLowerCase().includes(lowerCaseFilterValue)
            );
        }
        return result;
    }, [data, searchTerm, filterField, filterValue]);

    const sortedData = useMemo(() => {
        if (!sortField) return filteredData;
        return [...filteredData].sort((a, b) => {
            const aValue = a[sortField];
            const bValue = b[sortField];
            if (typeof aValue === 'string' && typeof bValue === 'string') {
                return sortDirection === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
            }
            if (typeof aValue === 'number' && typeof bValue === 'number') {
                return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
            }
            return 0;
        });
    }, [filteredData, sortField, sortDirection]);

    const handleSort = useCallback((field: keyof T) => {
        setSortField(field);
        setSortDirection(prev => (prev === 'asc' && sortField === field ? 'desc' : 'asc'));
    }, [sortField]);

    const handleSearch = useCallback((term: string) => setSearchTerm(term), []);

    return {
        sortedData,
        searchTerm,
        handleSearch,
        sortField,
        sortDirection,
        handleSort,
    };
}