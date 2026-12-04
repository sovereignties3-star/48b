
import React, { useState } from 'react';
import Card from './common/Card';
import Button from './common/Button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface SimulationResult {
    portfolio: string;
    probability: number;
}

const QuantumPortfolio: React.FC = () => {
    const [results, setResults] = useState<SimulationResult[] | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const runSimulation = () => {
        setIsLoading(true);
        setResults(null);
        // Simulate a delay for the quantum computation
        setTimeout(() => {
            // Mock results from a quantum simulator
            const mockCounts = {
                '001': 100, '010': 250, '011': 150,
                '101': 300, '110': 180, '111': 20
            };
            const totalShots = Object.values(mockCounts).reduce((a, b) => a + b, 0);
            const simulatedResults = Object.entries(mockCounts).map(([portfolio, count]) => ({
                portfolio: `Portfolio ${parseInt(portfolio, 2)}`,
                probability: (count / totalShots) * 100,
            })).sort((a,b) => b.probability - a.probability);
            setResults(simulatedResults);
            setIsLoading(false);
        }, 2000);
    };

    const COLORS = ['#4f46e5', '#6366f1', '#818cf8', '#a5b4fc', '#c7d2fe', '#e0e7ff', '#eef2ff'];

    return (
        <div className="space-y-8">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Quantum Portfolio Optimization</h2>
            <Card>
                <div className="flex flex-col md:flex-row gap-8">
                    <div className="md:w-1/3">
                        <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100">How it Works</h3>
                        <p className="mt-2 text-gray-600 dark:text-gray-400">
                            We use a quantum-inspired algorithm to explore a vast number of potential asset allocations simultaneously.
                            By leveraging principles like superposition, we can identify portfolios with optimal risk-to-return ratios far more efficiently than classical computers.
                        </p>
                        <p className="mt-4 text-gray-600 dark:text-gray-400">
                            Click "Run Simulation" to execute a simplified quantum circuit on a simulator. The results show the probabilities of different portfolio configurations being the optimal choice.
                        </p>
                        <Button onClick={runSimulation} isLoading={isLoading} className="mt-6">
                            Run Simulation
                        </Button>
                    </div>
                    <div className="md:w-2/3">
                        <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Simulation Results</h3>
                        <div className="h-80 w-full bg-gray-100 dark:bg-gray-700 rounded-md flex items-center justify-center">
                            {isLoading && <p className="text-gray-500">Running quantum simulation...</p>}
                            {!isLoading && !results && <p className="text-gray-500">Results will be displayed here.</p>}
                            {results && (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={results} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-600" />
                                        <XAxis type="number" unit="%" className="text-xs fill-gray-600 dark:fill-gray-400" />
                                        <YAxis type="category" dataKey="portfolio" className="text-xs fill-gray-600 dark:fill-gray-400" width={80}/>
                                        <Tooltip
                                             contentStyle={{ 
                                                backgroundColor: 'rgba(255, 255, 255, 0.8)', 
                                                border: '1px solid #ccc', 
                                                color: '#333'
                                            }}
                                            wrapperClassName="rounded-md"
                                            formatter={(value: number) => `${value.toFixed(2)}%`}
                                        />
                                        <Bar dataKey="probability" name="Probability">
                                          {results.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                          ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    );
};

export default QuantumPortfolio;
