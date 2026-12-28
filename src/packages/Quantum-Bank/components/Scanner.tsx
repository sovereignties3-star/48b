import React, { useState, useMemo } from 'react';
import Card from './common/Card';
import Input from './common/Input';
import Button from './common/Button';
import type { CartItem } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { processInStorePurchase } from '../services/apiService';

const ITEM_DATABASE: { [key: string]: { name: string; price: number } } = {
  "123456789012": { name: "Quantum Cola", price: 2.99 },
  "987654321098": { name: "Neutrino Nachos", price: 5.49 },
  "555555555555": { name: "Higgs Bison Jerky", price: 12.99 },
  "111222333444": { name: "Photon Phries", price: 3.99 },
};

const Scanner: React.FC = () => {
    const { user, refreshData } = useAuth();
    const [barcode, setBarcode] = useState('');
    const [cart, setCart] = useState<CartItem[]>([]);
    const [error, setError] = useState('');
    const [paymentStatus, setPaymentStatus] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    const handleScan = () => {
        setError('');
        setPaymentStatus('');
        const itemDetails = ITEM_DATABASE[barcode];
        if (itemDetails) {
            addToCart({ id: barcode, ...itemDetails });
            setBarcode(''); // Clear input after successful scan
        } else {
            setError('Item not found. Please try a different barcode.');
        }
    };

    const addToCart = (scannedItem: { id: string, name: string; price: number }) => {
        setCart(prevCart => {
            const existingItem = prevCart.find(item => item.id === scannedItem.id);
            if (existingItem) {
                return prevCart.map(item =>
                    item.id === scannedItem.id ? { ...item, quantity: item.quantity + 1 } : item
                );
            }
            return [...prevCart, { ...scannedItem, quantity: 1 }];
        });
    };
    
    const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
          handleScan();
        }
    };

    const handlePurchase = async () => {
        if (!user) return;
        setIsProcessing(true);
        setPaymentStatus('Processing payment...');
        
        try {
            await processInStorePurchase(user.username, cart);
            setPaymentStatus(`Successfully purchased ${cart.length} item(s) for a total of $${cartTotal.toFixed(2)} from your Quantum Bank Balance!`);
            setCart([]);
            refreshData(); // Refresh global data context
        } catch (error) {
            setPaymentStatus(`Payment failed: ${(error as Error).message}`);
        } finally {
            setIsProcessing(false);
        }
    };

    const cartTotal = useMemo(() => {
        return cart.reduce((total, item) => total + item.price * item.quantity, 0);
    }, [cart]);

    return (
        <div className="space-y-8 animate-fade-in">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100">In-Store Scanner & Payment</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card>
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Scan Item</h3>
                    <div className="aspect-video bg-gray-900 rounded-md flex items-center justify-center text-gray-500 mb-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                        <span className="ml-2">Camera Disabled in Demo</span>
                    </div>
                    <div className="space-y-2">
                        <Input 
                            label="Enter Barcode Manually"
                            id="barcode-input"
                            value={barcode}
                            onChange={(e) => setBarcode(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="e.g., 123456789012"
                        />
                         <Button onClick={handleScan} className="w-full">Add to Cart</Button>
                         {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
                    </div>
                </Card>
                <Card className="flex flex-col">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Shopping Cart</h3>
                    <div className="flex-1 space-y-2 overflow-y-auto">
                      {cart.length === 0 ? (
                        <p className="text-gray-500 dark:text-gray-400">Your cart is empty.</p>
                      ) : (
                        cart.map(item => (
                          <div key={item.id} className="flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 p-2 rounded-md">
                            <div>
                               <p className="font-medium text-gray-800 dark:text-gray-200">{item.name}</p>
                               <p className="text-sm text-gray-500 dark:text-gray-400">
                                {item.quantity} x ${item.price.toFixed(2)}
                               </p>
                            </div>
                            <p className="font-semibold text-gray-900 dark:text-gray-100">${(item.quantity * item.price).toFixed(2)}</p>
                          </div>
                        ))
                      )}
                    </div>
                     <div className="border-t border-gray-200 dark:border-gray-700 mt-4 pt-4">
                        {paymentStatus && <p className="text-green-500 font-semibold mb-2">{paymentStatus}</p>}
                        <div className="flex justify-between items-center text-xl font-bold mb-4">
                            <span className="text-gray-800 dark:text-gray-200">Total:</span>
                            <span className="text-indigo-600 dark:text-indigo-400">${cartTotal.toFixed(2)}</span>
                        </div>
                        <Button onClick={handlePurchase} className="w-full" disabled={cart.length === 0 || isProcessing} isLoading={isProcessing}>
                            Pay with Quantum Balance
                        </Button>
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default Scanner;