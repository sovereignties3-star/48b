"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { DocumentViewer } from "@/components/DocumentViewer";
import { fetchStatuteContent } from "@/lib/api"; // Assuming you have an API to fetch statute content

interface StatuteContent {
  title: string;
  sections: {
    [key: string]: {
      content: string;
      citations: string[];
    };
  };
}

export default function StatutePage() {
  const params = useParams();
  const slug = params.slug as string[]; // slug will be an array like ['title', 'section']

  const [statuteContent, setStatuteContent] = useState<StatuteContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (slug && slug.length === 2) {
      const [title, section] = slug;
      const fetchContent = async () => {
        setLoading(true);
        setError(null);
        try {
          // Assuming fetchStatuteContent takes title and section as arguments
          // and returns an object with title and sections keyed by section number
          const content = await fetchStatuteContent(title, section);
          setStatuteContent(content);
        } catch (err) {
          console.error("Error fetching statute content:", err);
          setError("Failed to load statute content.");
        } finally {
          setLoading(false);
        }
      };
      fetchContent();
    } else if (slug && slug.length === 1) {
      // Handle cases where only title is provided, perhaps display a table of contents for that title
      // For now, we'll assume slug always has title and section
      setError("Invalid URL format. Please provide both title and section.");
      setLoading(false);
    } else {
      setError("Invalid URL format. Please provide title and section.");
      setLoading(false);
    }
  }, [slug]);

  if (loading) {
    return <div className="container mx-auto p-4">Loading statute...</div>;
  }

  if (error) {
    return <div className="container mx-auto p-4 text-red-500">{error}</div>;
  }

  if (!statuteContent || !slug || slug.length !== 2) {
    return <div className="container mx-auto p-4">Statute not found or invalid URL.</div>;
  }

  const [title, section] = slug;
  const currentSectionData = statuteContent.sections[section];

  if (!currentSectionData) {
    return <div className="container mx-auto p-4">Section {section} not found in {title}.</div>;
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-4">{statuteContent.title}</h1>
      <h2 className="text-2xl font-semibold mb-4">Section {section}</h2>
      <DocumentViewer
        content={currentSectionData.content}
        citations={currentSectionData.citations}
      />
    </div>
  );
}

/*
Research Bibliography:

1.  **HOLC Guide to Legislative Drafting**
    *   Source: House Office of the Legislative Counsel Guide to Legislative Drafting (provided in prompt)
    *   Relevance: Provides foundational understanding of legislative structure, forms of legislation, U.S. Code organization, amending statutes, and drafting conventions. Essential for understanding how statutes are organized and referenced, which informs how content should be displayed and how citations are handled.

2.  **United States Code (U.S.C.) Structure and Navigation**
    *   Source: Information within the HOLC Guide (Sections II.A, II.B, II.C) and general knowledge of U.S. legal research.
    *   Relevance: Understanding the distinction between positive and non-positive law titles, how statutes are codified, and the importance of citing underlying statutes when necessary. This impacts how statute content is fetched and displayed, especially regarding citations.

3.  **Next.js Dynamic Routing and Client Components**
    *   Source: Next.js documentation (https://nextjs.org/docs/app/building-your-application/routing/dynamic-routes)
    *   Relevance: Explains how to create dynamic routes like `[...slug]/page.tsx` to handle variable URL paths (e.g., `/statutes/title-1/section-101`). Crucial for defining the page structure and parameter handling.

4.  **React Hooks (useEffect, useState)**
    *   Source: React documentation (https://react.dev/reference/react)
    *   Relevance: Standard hooks for managing component state (loading, error, data) and performing side effects (fetching data) in functional components.

5.  **Component Design: DocumentViewer**
    *   Source: Project's internal component library (assumed `components/DocumentViewer`).
    *   Relevance: The `DocumentViewer` component is central to rendering the statute text and highlighting citations. Its expected props (`content`, `citations`) guide the data structure needed from the API.

6.  **API Design for Statute Content Fetching**
    *   Source: Project's internal API utility (assumed `lib/api`).
    *   Relevance: The `fetchStatuteContent` function is a placeholder for the actual data retrieval mechanism. The expected return type (`StatuteContent`) is defined based on the needs of the `DocumentViewer` and the overall page structure.

7.  **Error Handling and Loading States**
    *   Source: General web development best practices.
    *   Relevance: Implementing robust UI feedback for users during data fetching and in case of errors.

This code is designed to dynamically fetch and display the content of a specific U.S. Code section based on the URL slug, utilizing a `DocumentViewer` component to render the text and highlight any identified citations. The structure adheres to Next.js dynamic routing conventions.
*/