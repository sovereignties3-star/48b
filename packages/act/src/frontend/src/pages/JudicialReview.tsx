import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Scale, ShieldCheck, AlertTriangle, TrendingUp } from "lucide-react";

interface OrderAnalysis {
  id: string;
  title: string;
  survivalProbability: number;
  youngstownCategory: 1 | 2 | 3;
  status: 'High Risk' | 'Moderate' | 'Stable';
}

const mockData: OrderAnalysis[] = [
  { id: "EO-2024-001", title: "National Infrastructure Resilience Directive", survivalProbability: 92, youngstownCategory: 1, status: 'Stable' },
  { id: "EO-2024-005", title: "Emergency Resource Allocation Protocol", survivalProbability: 78, youngstownCategory: 2, status: 'Moderate' },
  { id: "EO-2024-012", title: "Unilateral Trade Tariff Adjustment", survivalProbability: 34, youngstownCategory: 3, status: 'High Risk' },
  { id: "EO-2024-019", title: "Federal Agency Streamlining Initiative", survivalProbability: 88, youngstownCategory: 1, status: 'Stable' },
];

export default function JudicialReview() {
  const [data, setData] = useState<OrderAnalysis[]>([]);

  useEffect(() => {
    setData(mockData);
  }, []);

  const getCategoryColor = (cat: number) => {
    switch (cat) {
      case 1: return "text-green-600";
      case 2: return "text-yellow-600";
      case 3: return "text-red-600";
      default: return "text-gray-600";
    }
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center gap-3">
        <Scale className="w-8 h-8 text-primary" />
        <h1 className="text-3xl font-bold tracking-tight">Judicial Review Analytics</h1>
      </div>

      <Alert className="bg-slate-50 border-l-4 border-l-primary">
        <ShieldCheck className="h-5 w-5" />
        <AlertTitle>Constitutional Alignment Engine</AlertTitle>
        <AlertDescription>
          Simulating Supreme Court scrutiny based on the Youngstown tripartite framework. 
          Orders in Category 1 (Congressional Authorization) demonstrate the highest survival probability.
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {data.map((order) => (
          <Card key={order.id}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{order.id}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{order.survivalProbability}%</div>
              <p className="text-xs text-muted-foreground mt-1">Survival Probability</p>
              <Progress value={order.survivalProbability} className="mt-3" />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Executive Order Docket Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Youngstown Category</TableHead>
                <TableHead>Risk Assessment</TableHead>
                <TableHead className="text-right">Survival Probability</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">{order.id}</TableCell>
                  <TableCell>{order.title}</TableCell>
                  <TableCell className={`font-bold ${getCategoryColor(order.youngstownCategory)}`}>
                    Category {order.youngstownCategory}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {order.status === 'High Risk' ? <AlertTriangle className="w-4 h-4 text-red-500" /> : <TrendingUp className="w-4 h-4 text-green-500" />}
                      {order.status}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono">{order.survivalProbability}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}