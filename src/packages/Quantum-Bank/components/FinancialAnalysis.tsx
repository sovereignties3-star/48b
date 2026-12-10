import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import Card from './common/Card';
import Button from './common/Button';
import { useAuth } from '../contexts/AuthContext';
import { getFinancialAnalysisData, AnalysisData, Anomaly } from '../services/dataService';
import * as apiService from '../services/apiService';

const FinancialAnalysis: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<AnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDeploying, setIsDeploying] = useState(false);
  const [deployStatus, setDeployStatus] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      if (user) {
        setLoading(true);
        const analysisData = await getFinancialAnalysisData(user.username);
        setData(analysisData);
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  const handleDeploy = async () => {
      if (!user) return;
      setIsDeploying(true);
      setDeployStatus('');
      try {
        const result = await apiService.deployToHuggingFace(user.username);
        setDeployStatus(result);
      } catch (error) {
        setDeployStatus((error as Error).message);
      } finally {
        setIsDeploying(false);
      }
  }

  if (loading || !data) {
    return <div className="text-center p-8">Loading financial analysis...</div>;
  }
  
  return (
    <div className="space-y-8 animate-fade-in">
      <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Financial Analysis</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">Monthly Spending (Last 6 Months)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.monthlySpending}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
              <XAxis dataKey="month" className="text-xs fill-gray-600 dark:fill-gray-400"/>
              <YAxis className="text-xs fill-gray-600 dark:fill-gray-400" tickFormatter={(value) => `$${value}`}/>
              <Tooltip
                contentStyle={{ backgroundColor: 'rgba(31, 41, 55, 0.8)', border: 'none', color: '#fff', borderRadius: '0.5rem' }}
                formatter={(value: number) => `$${value.toFixed(2)}`}
              />
              <Legend />
              <Bar dataKey="spending" fill="#4f46e5" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card>
          <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">Predicted Future Spending</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data.predictedSpending}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700"/>
              <XAxis dataKey="month" className="text-xs fill-gray-600 dark:fill-gray-400"/>
              <YAxis className="text-xs fill-gray-600 dark:fill-gray-400" tickFormatter={(value) => `$${value}`}/>
              <Tooltip 
                contentStyle={{ backgroundColor: 'rgba(31, 41, 55, 0.8)', border: 'none', color: '#fff', borderRadius: '0.5rem' }}
                formatter={(value: number) => `$${value.toFixed(2)}`}
              />
              <Legend />
              <Line type="monotone" dataKey="predicted" stroke="#8884d8" activeDot={{ r: 8 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

       <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
            <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">Detected Anomalies</h3>
            <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Amount</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Description</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Reason</th>
                </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {data.anomalies.length > 0 ? data.anomalies.map((anomaly: Anomaly) => (
                    <tr key={anomaly.tx.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{new Date(anomaly.tx.date).toLocaleDateString()}</td>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${anomaly.tx.amount < 0 ? 'text-red-500' : 'text-green-500'}`}>${anomaly.tx.amount.toFixed(2)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{anomaly.tx.description}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{anomaly.reason}</td>
                    </tr>
                )) : (
                    <tr>
                        <td colSpan={4} className="text-center py-4 text-gray-500 dark:text-gray-400">No anomalies detected.</td>
                    </tr>
                )}
                </tbody>
            </table>
            </div>
        </Card>
         <Card>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">AI-Powered Tools</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
                Our AI models are constantly learning from your transaction data. You can deploy your personalized anomaly detection model to your Hugging Face account to make it portable and version-controlled.
            </p>
            <Button onClick={handleDeploy} isLoading={isDeploying}>
                Train & Deploy to Hugging Face
            </Button>
            {deployStatus && <p className="text-green-500 text-sm mt-4">{deployStatus}</p>}
        </Card>
      </div>
    </div>
  );
};

export default FinancialAnalysis;