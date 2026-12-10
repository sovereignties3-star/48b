
import React, { useState, useEffect } from 'react';
import Card from './common/Card';
import Input from './common/Input';
import Button from './common/Button';
import { useAuth } from '../contexts/AuthContext';
import * as dataService from '../services/dataService';

interface BudgetCategoryProps {
  name: string;
  budgeted: number;
  spent: number;
}

const BudgetCategory: React.FC<BudgetCategoryProps> = ({ name, budgeted, spent }) => {
  const percentage = Math.min((spent / budgeted) * 100, 100);
  const remaining = budgeted - spent;
  
  let progressBarColor = 'bg-indigo-500';
  if (percentage > 90) progressBarColor = 'bg-red-500';
  else if (percentage > 75) progressBarColor = 'bg-yellow-500';

  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="font-medium text-gray-800 dark:text-gray-200">{name}</span>
        <span className="text-sm text-gray-500 dark:text-gray-400">
          ${spent.toFixed(2)} / ${budgeted.toFixed(2)}
        </span>
      </div>
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4">
        <div 
          className={`h-4 rounded-full transition-all duration-500 ${progressBarColor}`} 
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
      <p className={`text-right text-sm mt-1 ${remaining < 0 ? 'text-red-500' : 'text-gray-500 dark:text-gray-400'}`}>
        {remaining >= 0 ? `$${remaining.toFixed(2)} remaining` : `$${Math.abs(remaining).toFixed(2)} over budget`}
      </p>
    </div>
  );
};

const Budgeting: React.FC = () => {
  const { user, refreshData } = useAuth();
  const [budgets, setBudgets] = useState<dataService.BudgetWithSpending[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newCategory, setNewCategory] = useState('');
  const [newLimit, setNewLimit] = useState('');

  const fetchBudgets = async () => {
    if (user) {
      setIsLoading(true);
      const budgetData = await dataService.getBudgetsWithSpending(user.username);
      setBudgets(budgetData);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBudgets();
  }, [user]);
  
  const handleAddBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user && newCategory && newLimit) {
      await dataService.updateBudget(user.username, { category: newCategory, limit: parseFloat(newLimit) });
      setNewCategory('');
      setNewLimit('');
      await fetchBudgets();
      refreshData();
    }
  };

  if (isLoading) {
    return <div className="text-center p-8">Loading budgets...</div>;
  }
  
  const totalBudgeted = budgets.reduce((sum, b) => sum + b.limit, 0);
  const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);

  return (
    <div className="space-y-8 animate-fade-in">
      <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Budgeting Tools</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Total Monthly Budget</h3>
            {budgets.length > 0 ? (
                <BudgetCategory name="Overall" budgeted={totalBudgeted} spent={totalSpent} />
            ) : (
                <p className="text-gray-500 dark:text-gray-400">No budgets set. Add a category below to start.</p>
            )}
        </Card>
        <Card>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Add a New Budget</h3>
            <form onSubmit={handleAddBudget} className="space-y-3">
                <Input 
                    label="Category Name" 
                    value={newCategory} 
                    onChange={e => setNewCategory(e.target.value)}
                    placeholder="e.g., Groceries"
                    required
                />
                <Input 
                    label="Monthly Limit ($)" 
                    type="number"
                    value={newLimit}
                    onChange={e => setNewLimit(e.target.value)}
                    placeholder="e.g., 500"
                    required
                />
                <Button type="submit" className="w-full">Add Budget</Button>
            </form>
        </Card>
      </div>
      <Card>
        <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-6">Budget Categories</h3>
        {budgets.length > 0 ? (
            <div className="space-y-6">
              {budgets.map(budget => (
                <BudgetCategory key={budget.category} name={budget.category} budgeted={budget.limit} spent={budget.spent} />
              ))}
            </div>
        ) : (
             <p className="text-gray-500 dark:text-gray-400 text-center py-4">You haven't created any budgets yet.</p>
        )}
      </Card>
    </div>
  );
};

export default Budgeting;