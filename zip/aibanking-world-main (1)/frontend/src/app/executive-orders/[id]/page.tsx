"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";

interface ExecutiveOrder {
  id: string;
  title: string;
  date: string;
  content: string;
  // Add other relevant fields as needed, e.g., historical context, related laws
}

// Mock data for demonstration. In a real application, this would come from an API.
const mockExecutiveOrders: Record<string, ExecutiveOrder> = {
  "13985": {
    id: "13985",
    title: "Advancing Racial Equity and Support for Underserved Communities Through the Federal Government",
    date: "January 25, 2021",
    content: `
## Advancing Racial Equity and Support for Underserved Communities Through the Federal Government

By the authority vested in me as President by the Constitution and the laws of the United States, it is hereby ordered as follows:

**Section 1. Policy.** It shall be the policy of my Administration to pursue a comprehensive approach to advancing equity for all, including people of color and others who have been historically underserved, marginalized, and discriminated against. When we, as a Nation, are not working for everyone, we are not working for anyone. We must now, as we begin a new chapter in our Nation’s history, accelerate progress toward the promise of equality and justice for all individuals, regardless of their race or ethnicity, gender and gender identity, sexual orientation, religion, disability, age, or origin.

**Sec. 2. Definitions.** For the purposes of this order:

(a) The term “equity” means the consistent and systematic fair, just, and impartial treatment of all individuals, including individuals who belong to communities that have been systematically denied such treatment, based on their race or ethnicity, gender and gender identity, sexual orientation, religion, disability, age, or origin.

(b) The term “Racial Equity” means the consistent and systematic fair, just, and impartial treatment of all individuals, regardless of their race or ethnicity. Achieving racial equity requires the systematic dismantling of barriers, both explicit and implicit, that have resulted in intergenerational wealth, health, and other disparities among racial and ethnic groups.

(c) The term “underserved communities” means communities that face systemic barriers to opportunities and the resources necessary to thrive.

**Sec. 3. Whole-of-Government Equity Agenda.** To advance equity, the Federal Government must take a whole-of-government approach that identifies and addresses the systemic barriers that have perpetuated discrimination and exclusion.

(a) **Equity Assessments.** Within 200 days of the date of this order, each agency head shall direct the senior agency official responsible for equity to conduct a review of the agency’s programs and policies to identify and address any inequities. The review shall include an assessment of whether and to what extent the agency’s programs and policies promote or perpetuate systemic barriers to the full participation of all individuals, including in the following areas:
    (1) Housing;
    (2) Healthcare;
    (3) Education;
    (4) Civil and criminal justice;
    (5) Environmental justice;
    (6) Economic opportunity;
    (7) Voting rights; and
    (8) Federal employment.

(b) **Equity Action Plans.** Within 200 days of the date of this order, each agency head shall develop and submit to the Director of the Office of Management and Budget (OMB) an equity action plan that outlines the steps the agency will take to advance equity. The plan shall include:
    (1) A description of the agency’s equity assessment findings;
    (2) Specific, measurable, achievable, relevant, and time-bound (SMART) goals for advancing equity;
    (3) A plan for achieving those goals, including any necessary policy changes, programmatic reforms, or new initiatives; and
    (4) Metrics for tracking progress toward those goals.

(c) **Data Collection and Analysis.** Agencies shall, to the extent practicable and permitted by law, collect and analyze data disaggregated by race, ethnicity, gender, disability, and other relevant demographic factors to identify and address inequities.

**Sec. 4. Federal Workforce Equity.** Agencies shall promote diversity, equity, inclusion, and accessibility within the Federal workforce. This includes:

(a) Ensuring that hiring, promotion, and retention practices are equitable and free from bias.
(b) Providing training and development opportunities that promote equity and inclusion.
(c) Creating an inclusive work environment where all employees feel valued and respected.

**Sec. 5. Interagency Working Group on Equity.** There is established an Interagency Working Group on Equity, chaired by the Domestic Policy Council, to coordinate the implementation of this order and to advise the President on matters relating to equity.

**Sec. 6. General Provisions.**

(a) Nothing in this order shall be construed to operate to the prejudice of the rights of any person or entity under any law or regulation.

(b) This order shall be implemented consistent with applicable law and subject to the availability of appropriations.

(c) Independent agencies are authorized to take all necessary steps to implement the provisions of this order.

(d) This order is intended to improve the internal management of the Federal Government and is not intended to, and does not, create any right or benefit, substantive or procedural, enforceable at law or in equity by any party against the United States, its departments, agencies, or entities, its officers or employees, or any other person.

**Sec. 7. Effective Date.** This order shall take effect immediately.

**THE WHITE HOUSE,**
**January 25, 2021.**

[Signature]
**JOSEPH R. BIDEN JR.**
    `,
  },
  // Add more mock executive orders as needed
};

// Placeholder for a visualization component.
// In a real application, this would be a complex component that renders a graph or diagram.
const LegalAuthorityVisualization = ({ orderId }: { orderId: string }) => {
  return (
    <div className="mt-8 p-4 border rounded-lg shadow-sm bg-gray-50">
      <h3 className="text-lg font-semibold mb-3">Legal Authority Visualization</h3>
      <p className="text-gray-600">
        Visualizing the legal basis for Executive Order {orderId}...
      </p>
      {/* Placeholder for the actual visualization */}
      <div className="w-full h-64 bg-gray-200 rounded-md flex items-center justify-center text-gray-500">
        [Visualization Placeholder]
      </div>
      <p className="text-sm text-gray-500 mt-2">
        This section would dynamically display the constitutional provisions, statutes, and prior executive orders that form the legal foundation for this executive order.
      </p>
    </div>
  );
};

export default function ExecutiveOrderPage() {
  const params = useParams();
  const orderId = params.id as string;
  const [executiveOrder, setExecutiveOrder] = useState<ExecutiveOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (orderId) {
      setLoading(true);
      // Simulate fetching data from an API
      setTimeout(() => {
        const order = mockExecutiveOrders[orderId];
        if (order) {
          setExecutiveOrder(order);
          setError(null);
        } else {
          setError(`Executive Order with ID "${orderId}" not found.`);
          setExecutiveOrder(null);
        }
        setLoading(false);
      }, 500); // Simulate network delay
    }
  }, [orderId]);

  if (loading) {
    return (
      <div className="container mx-auto p-4 animate-pulse">
        <div className="h-12 bg-gray-300 rounded-lg mb-6"></div>
        <div className="h-8 bg-gray-300 rounded-lg mb-4"></div>
        <div className="h-6 bg-gray-300 rounded-lg mb-8"></div>
        <div className="h-96 bg-gray-200 rounded-lg"></div>
        <div className="mt-8 h-64 bg-gray-200 rounded-lg"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-4 text-red-600">
        <h1 className="text-3xl font-bold mb-4">Error</h1>
        <p>{error}</p>
      </div>
    );
  }

  if (!executiveOrder) {
    return (
      <div className="container mx-auto p-4">
        <h1 className="text-3xl font-bold mb-4">Executive Order Not Found</h1>
        <p>The requested executive order could not be loaded.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 lg:p-8">
      <header className="mb-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-2">{executiveOrder.title}</h1>
        <p className="text-xl text-gray-600">Executive Order {executiveOrder.id}</p>
        <p className="text-lg text-gray-500">{executiveOrder.date}</p>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <section className="lg:col-span-2 bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-semibold text-gray-700 mb-4">Full Text</h2>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeRaw]}
            className="prose max-w-none text-gray-800 leading-relaxed"
          >
            {executiveOrder.content}
          </ReactMarkdown>
        </section>

        <aside className="lg:col-span-1">
          <div className="bg-white p-6 rounded-lg shadow-md mb-8">
            <h3 className="text-lg font-semibold mb-3">Metadata</h3>
            <ul className="space-y-2 text-gray-600">
              <li><strong>Order ID:</strong> {executiveOrder.id}</li>
              <li><strong>Date Issued:</strong> {executiveOrder.date}</li>
              {/* Add more metadata fields here */}
            </ul>
          </div>

          <LegalAuthorityVisualization orderId={orderId} />
        </aside>
      </main>
    </div>
  );
}

/*
Bibliography:

- HOLC Guide to Legislative Drafting:
  - Forms of legislation
  - How Federal statutes are organized (Public Laws, Statutes at Large, United States Code)
  - Positive versus non-positive law titles of the U.S. Code
  - Organization within a bill
  - General template for structuring content
  - Amending statutes
  - Use of particular legislative provisions (Purposes and findings, Authorization of appropriations, Effective date)
  - Three important conventions (means vs. includes, shall vs. may, singular preferred)
  - Sources and additional information

- React Markdown Documentation: https://github.com/remarkjs/react-markdown
- GFM (GitHub Flavored Markdown) Remark Plugin: https://github.com/remarkjs/remark-gfm
- Rehype Raw Plugin: https://github.com/rehypejs/rehype-raw

- Next.js App Router Documentation: https://nextjs.org/docs/app
  - Dynamic Routes (`[id]`)
  - Client Components (`"use client"`)
  - `useParams` hook

- Tailwind CSS Documentation: https://tailwindcss.com/docs
*/