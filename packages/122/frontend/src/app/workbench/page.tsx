"use client";

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { InfoCircledIcon } from "@radix-ui/react-icons";

// Dynamically import the Monaco Editor to avoid SSR issues
const Editor = dynamic(() => import('@/components/Editor'), {
  ssr: false,
  loading: () => <p>Loading editor...</p>,
});

// Placeholder for Style Checker and Authority Analysis components
const StyleChecker = () => (
  <Card className="h-full">
    <CardHeader>
      <CardTitle>Style Checker</CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-sm text-muted-foreground">
        This section will analyze your draft against the HOLC Guide to Legislative Drafting conventions.
        It will flag potential issues related to clarity, precision, and adherence to established drafting principles.
      </p>
      <div className="mt-4 space-y-2">
        <Alert>
          <InfoCircledIcon className="h-4 w-4" />
          <AlertTitle>Convention Check</AlertTitle>
          <AlertDescription>
            Identifies potential misuse of terms like "means" vs. "includes", "shall" vs. "may", and singular vs. plural.
          </AlertDescription>
        </Alert>
        <Alert>
          <InfoCircledIcon className="h-4 w-4" />
          <AlertTitle>Structural Analysis</AlertTitle>
          <AlertDescription>
            Checks for adherence to standard bill structure, section organization, and the general template for content.
          </AlertDescription>
        </Alert>
        <Alert>
          <InfoCircledIcon className="h-4 w-4" />
          <AlertTitle>Clarity and Precision</AlertTitle>
          <AlertDescription>
            Flags ambiguous phrasing, redundant language, and potential inconsistencies with operative text.
          </AlertDescription>
        </Alert>
      </div>
    </CardContent>
    <CardFooter>
      <Button variant="outline" className="w-full">Run Style Check</Button>
    </CardFooter>
  </Card>
);

const AuthorityAnalysis = () => (
  <Card className="h-full">
    <CardHeader>
      <CardTitle>Authority Analysis</CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-sm text-muted-foreground">
        This tool helps verify the accuracy and applicability of statutory citations and references within your draft.
        It ensures that you are correctly referencing existing law, distinguishing between positive and non-positive law titles,
        and handling amendments appropriately.
      </p>
      <div className="mt-4 space-y-2">
        <Alert>
          <InfoCircledIcon className="h-4 w-4" />
          <AlertTitle>Citation Verification</AlertTitle>
          <AlertDescription>
            Checks the format and validity of U.S. Code and Statutes at Large citations.
          </AlertDescription>
        </Alert>
        <Alert>
          <InfoCircledIcon className="h-4 w-4" />
          <AlertTitle>Positive Law Distinction</AlertTitle>
          <AlertDescription>
            Identifies whether cited provisions are part of positive law titles and advises on correct citation methods.
          </AlertDescription>
        </Alert>
        <Alert>
          <InfoCircledIcon className="h-4 w-4" />
          <AlertTitle>Amendment Handling</AlertTitle>
          <AlertDescription>
            Assists in correctly referencing amended statutes and understanding the implications of "outside the quotes" vs. "inside the quotes" material.
          </AlertDescription>
        </Alert>
      </div>
    </CardContent>
    <CardFooter>
      <Button variant="outline" className="w-full">Analyze Authorities</Button>
    </CardFooter>
  </Card>
);

export default function LegislativeWorkbench() {
  const [draftContent, setDraftContent] = useState<string>(`// Start drafting your legislative text here.
// Refer to the HOLC Guide to Legislative Drafting for style and conventions.

// Example: A simple definition section
/**
 * @section Definitions
 *
 * As used in this Act:
 *
 * (1) The term "agency" means any executive department, independent establishment, or other
 *     instrumentality of the executive branch of the Federal Government.
 *
 * (2) The term "covered entity" includes any person, corporation, or other entity that
 *     receives Federal funding.
 */

// Example: An operative provision
/**
 * @section Prohibition on certain actions
 *
 * A Federal agency shall not enter into a contract with a covered entity that has been
 * found to be in violation of section 101 of this Act.
 */

// Example: An effective date provision
/**
 * @section Effective date
 *
 * This Act shall take effect on the date of its enactment.
 */
`);

  const [activeTab, setActiveTab] = useState("editor");

  const handleDraftChange = (content: string) => {
    setDraftContent(content);
  };

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Legislative Drafter's Workbench</h1>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="editor">Drafting Editor</TabsTrigger>
          <TabsTrigger value="style-checker">Style Checker</TabsTrigger>
          <TabsTrigger value="authority-analysis">Authority Analysis</TabsTrigger>
        </TabsList>

        <div className="mt-6 h-[70vh] grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TabsContent value="editor" className="h-full m-0">
            <Card className="h-full flex flex-col">
              <CardHeader>
                <CardTitle>Drafting Editor</CardTitle>
              </CardHeader>
              <CardContent className="flex-grow p-0">
                <ScrollArea className="h-full w-full">
                  <div className="p-4">
                    <Editor
                      language="plaintext" // Or a custom language for legislative text
                      value={draftContent}
                      onChange={handleDraftChange}
                      theme="vs-dark" // Or a custom theme
                      options={{
                        wordWrap: 'on',
                        minimap: { enabled: false },
                        scrollBeyondLastLine: false,
                        fontSize: 14,
                      }}
                    />
                  </div>
                </ScrollArea>
              </CardContent>
              <CardFooter>
                <Button className="w-full">Save Draft</Button>
              </CardFooter>
            </Card>
          </TabsContent>

          <TabsContent value="style-checker" className="h-full m-0">
            <StyleChecker />
          </TabsContent>

          <TabsContent value="authority-analysis" className="h-full m-0">
            <AuthorityAnalysis />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}

/*
 * Research Sources:
 *
 * - HOLC Guide to Legislative Drafting (Online Guide)
 *   - https://www.house.gov/legislative-counsel/legislative-drafting
 *
 * - House Legislative Counsel's Manual on Drafting Style (Ward M. Hussey, Anthony J. Sciascia)
 * - Lawrence E. Filson and Sandra L. Strokoff, The Legislative Drafter's Desk Reference, 2nd ed. (CQ Press, 2008)
 * - Tobias A. Dorsey, Legislative Drafter's Deskbook: A Practical Guide (TheCapitol.Net, 2006)
 * - Bryan A. Garner and Joseph Kimble, Essentials for Drafting Clear Legal Rules (2024)
 */