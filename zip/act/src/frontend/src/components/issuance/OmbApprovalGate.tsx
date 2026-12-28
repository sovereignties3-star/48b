import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, XCircle, FileText, ShieldCheck } from "lucide-react";

interface OmbApprovalGateProps {
  draftId: string;
  draftTitle: string;
  onApprove: (comments: string) => void;
  onReject: (comments: string) => void;
}

export const OmbApprovalGate: React.FC<OmbApprovalGateProps> = ({ 
  draftId, 
  draftTitle, 
  onApprove, 
  onReject 
}) => {
  const [comments, setComments] = useState('');
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected'>('pending');

  const handleAction = (action: 'approve' | 'reject') => {
    if (action === 'approve') {
      setStatus('approved');
      onApprove(comments);
    } else {
      setStatus('rejected');
      onReject(comments);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6">
      <Card className="border-t-4 border-t-blue-800 shadow-lg">
        <CardHeader>
          <div className="flex items-center gap-2 text-blue-800 mb-2">
            <ShieldCheck size={24} />
            <span className="font-bold uppercase tracking-wider text-sm">OMB Executive Review Gate</span>
          </div>
          <CardTitle className="text-2xl">Review: {draftTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-slate-50 p-4 rounded-md border border-slate-200">
            <h3 className="font-semibold text-slate-700 mb-2 flex items-center gap-2">
              <FileText size={18} />
              Draft Reference ID: {draftId}
            </h3>
            <p className="text-sm text-slate-600">
              Pursuant to Executive Order 11,030, this directive is submitted for review of form, 
              legality, and alignment with national policy objectives. Please provide your 
              determination below.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="comments">Reviewer Comments & Justification</Label>
            <Textarea
              id="comments"
              placeholder="Enter legal analysis, policy alignment notes, or reasons for disapproval..."
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              className="min-h-[150px]"
            />
          </div>

          {status === 'pending' ? (
            <div className="flex gap-4 pt-4">
              <Button 
                onClick={() => handleAction('approve')}
                className="flex-1 bg-green-700 hover:bg-green-800 text-white"
              >
                <CheckCircle className="mr-2 h-4 w-4" /> Approve for OLC Review
              </Button>
              <Button 
                onClick={() => handleAction('reject')}
                variant="destructive"
                className="flex-1"
              >
                <XCircle className="mr-2 h-4 w-4" /> Disapprove / Request Revision
              </Button>
            </div>
          ) : (
            <Alert className={status === 'approved' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}>
              <AlertDescription className="font-medium">
                {status === 'approved' 
                  ? "Draft successfully approved and forwarded to the Office of Legal Counsel." 
                  : "Draft rejected. Comments have been logged and returned to the originating agency."}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
};