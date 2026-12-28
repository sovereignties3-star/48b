
export const RemitraxAPIService = {
    fetchRecipients: async () => {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 500));
        return [
            { id: '1', name: 'Alice Wonderland', email: 'alice@example.com', avatar: 'A' },
            { id: '2', name: 'Bob Builder', email: 'bob@example.com', avatar: 'B' },
            { id: '3', name: 'Charlie Chocolate', email: 'charlie@example.com', avatar: 'C' },
            { id: '4', name: 'David Dreamer', email: 'david@example.com', avatar: 'D' },
            { id: '5', name: 'Eve Entropy', email: 'eve@example.com', avatar: 'E' }
        ];
    },
    fetchCurrencies: async () => {
        return ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY'];
    }
};
