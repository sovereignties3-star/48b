import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle2, FileText, ShieldCheck } from "lucide-react";

interface OlcCertificationProps {
  orderId: string;
  onCertify: (data: { certificationText: string; signedBy: string }) => void;
}

export const OlcCertification: React.FC<OlcCertificationProps> = ({ orderId, onCertify }) => {
  const [certificationText, setCertificationText] = useState('');
  const [signedBy, setSignedBy] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCertify({ certificationText, signedBy });
    setIsSubmitted(true);
  };

  if (isSubmitted) {
    return (
      <Alert className="bg-green-50 border-green-200">
        <CheckCircle2 className="h-5 w-5 text-green-600" />
        <AlertDescription className="text-green-800 font-medium">
          Legal certification successfully attached to Executive Order {orderId}.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card className="w-full max-w-2xl shadow-sm border-slate-200">
      <CardHeader className="bg-slate-50 border-b border-slate-200">
        <CardTitle className="flex items-center gap-2 text-lg text-slate-800">
          <ShieldCheck className="h-5 w-5 text-blue-700" />
          Office of Legal Counsel (OLC) Certification
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="certificationText" className="font-semibold text-slate-700">
              Legal Analysis and Certification Statement
            </Label>
            <Textarea
              id="certificationText"
              placeholder="Enter the formal legal certification regarding the form and legality of the proposed Executive Order..."
              className="min-h-[200px] border-slate-300 focus:border-blue-500"
              value={certificationText}
              onChange={(e) => setCertificationText(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="signedBy" className="font-semibold text-slate-700">
              Certifying Official
            </Label>
            <input
              id="signedBy"
              type="text"
              placeholder="Name and Title of OLC Official"
              className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
              value={signedBy}
              onChange={(e) => setSignedBy(e.target.value)}
              required
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button 
              type="submit" 
              className="bg-blue-800 hover:bg-blue-900 text-white flex items-center gap-2"
            >
              <FileText className="h-4 w-4" />
              Submit Certification
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};