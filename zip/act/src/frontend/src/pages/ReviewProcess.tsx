import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ExecutiveOrder {
  id: string;
  title: string;
  status: 'Drafting' | 'OMB' | 'OLC' | 'AG' | 'Presidential' | 'Published';
  priority: 'High' | 'Medium' | 'Low';
}

const INITIAL_ORDERS: ExecutiveOrder[] = [
  { id: 'EO-2024-001', title: 'Righteous Governance Initiative', status: 'OMB', priority: 'High' },
  { id: 'EO-2024-002', title: 'Constitutional Integrity Act', status: 'OLC', priority: 'High' },
  { id: 'EO-2024-003', title: 'National Prosperity Directive', status: 'Drafting', priority: 'Medium' },
  { id: 'EO-2024-004', title: 'Federal Efficiency Reform', status: 'AG', priority: 'Low' },
  { id: 'EO-2024-005', title: 'Unity and Defense Order', status: 'Presidential', priority: 'High' },
];

const COLUMNS = ['Drafting', 'OMB', 'OLC', 'AG', 'Presidential', 'Published'];

export default function ReviewProcess() {
  const [orders] = useState<ExecutiveOrder[]>(INITIAL_ORDERS);

  return (
    <div className="p-6 h-full bg-slate-50">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Executive Order Review Pipeline</h1>
        <p className="text-slate-600">Tracking the righteous path of presidential directives through legal and administrative review.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 h-[calc(100vh-150px)]">
        {COLUMNS.map((column) => (
          <div key={column} className="flex flex-col h-full">
            <div className="bg-slate-200 p-3 rounded-t-lg font-semibold text-slate-700 text-sm uppercase tracking-wider">
              {column}
            </div>
            <ScrollArea className="flex-1 bg-slate-100 p-2 rounded-b-lg border border-slate-200">
              {orders
                .filter((order) => order.status === column)
                .map((order) => (
                  <Card key={order.id} className="mb-3 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
                    <CardHeader className="p-3 pb-2">
                      <CardTitle className="text-sm font-medium text-slate-800">{order.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="p-3 pt-0 flex justify-between items-center">
                      <span className="text-xs text-slate-500 font-mono">{order.id}</span>
                      <Badge variant={order.priority === 'High' ? 'destructive' : 'secondary'}>
                        {order.priority}
                      </Badge>
                    </CardContent>
                  </Card>
                ))}
            </ScrollArea>
          </div>
        ))}
      </div>
    </div>
  );
}