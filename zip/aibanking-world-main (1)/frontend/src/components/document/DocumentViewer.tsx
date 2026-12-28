import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { parseLegalText } from '../../utils/legalParser'; // Assuming a utility for parsing
import CitationLink from '../citation/CitationLink'; // Assuming a component for linking citations

interface DocumentViewerProps {
  documentContent: string;
}

const DocumentViewer: React.FC<DocumentViewerProps> = ({ documentContent }) => {
  const [parsedContent, setParsedContent] = useState<any[]>([]);
  const location = useLocation();

  useEffect(() => {
    const parseContent = async () => {
      try {
        const result = await parseLegalText(documentContent);
        setParsedContent(result);
      } catch (error) {
        console.error("Error parsing document content:", error);
        // Handle error, perhaps by displaying an error message to the user
        setParsedContent([{ type: 'error', content: 'Failed to load document.' }]);
      }
    };

    if (documentContent) {
      parseContent();
    }
  }, [documentContent, location]); // Re-parse if content or location changes

  const renderNode = (node: any, index: number) => {
    switch (node.type) {
      case 'heading':
        const HeadingTag = `h${node.level}` as keyof JSX.IntrinsicElements;
        return (
          <HeadingTag key={index} className="document-heading">
            {node.children.map(renderNode)}
          </HeadingTag>
        );
      case 'paragraph':
        return (
          <p key={index} className="document-paragraph">
            {node.children.map(renderNode)}
          </p>
        );
      case 'list':
        const ListTag = node.ordered ? 'ol' : 'ul';
        return (
          <ListTag key={index} className={`document-list ${node.ordered ? 'ordered' : 'unordered'}`}>
            {node.children.map(renderNode)}
          </ListTag>
        );
      case 'listItem':
        return (
          <li key={index} className="document-list-item">
            {node.children.map(renderNode)}
          </li>
        );
      case 'text':
        return (
          <span key={index}>
            {node.children.map(renderNode)}
          </span>
        );
      case 'bold':
        return (
          <strong key={index} className="document-bold">
            {node.children.map(renderNode)}
          </strong>
        );
      case 'italic':
        return (
          <em key={index} className="document-italic">
            {node.children.map(renderNode)}
          </em>
        );
      case 'link':
        return (
          <a key={index} href={node.url} className="document-link" target="_blank" rel="noopener noreferrer">
            {node.children.map(renderNode)}
          </a>
        );
      case 'citation':
        return (
          <CitationLink key={index} citation={node.content} />
        );
      case 'code':
        return (
          <code key={index} className="document-code">
            {node.content}
          </code>
        );
      case 'table':
        return (
          <table key={index} className="document-table">
            {node.children.map(renderNode)}
          </table>
        );
      case 'tableRow':
        return (
          <tr key={index} className="document-table-row">
            {node.children.map(renderNode)}
          </tr>
        );
      case 'tableCell':
        return (
          <td key={index} className={`document-table-cell ${node.header ? 'header' : ''}`}>
            {node.children.map(renderNode)}
          </td>
        );
      case 'error':
        return (
          <div key={index} className="document-error">
            {node.content}
          </div>
        );
      default:
        // Fallback for unknown node types
        return <span key={index}>{JSON.stringify(node)}</span>;
    }
  };

  return (
    <div className="document-viewer">
      {parsedContent.map((node, index) => renderNode(node, index))}
    </div>
  );
};

export default DocumentViewer;

/*
Research Bibliography:

1.  HOLC Guide to Legislative Drafting. House Office of the Legislative Counsel.
    -   This document provides the foundational structure and conventions for legislative drafting, including forms of legislation, organization of statutes, amending statutes, and specific provision usage. It informs the parsing logic for identifying different sections, headings, and the overall structure of legal text.

2.  United States Code (U.S.C.) and Statutes at Large.
    -   Understanding how laws are codified and published is crucial. The distinction between positive and non-positive law titles, and the referencing of underlying statutes, influences how citations are handled and potentially how the parser should interpret different legal references.

3.  React Documentation (for component structure, hooks like useState, useEffect, useLocation).
    -   Standard React practices for managing state, handling side effects, and accessing routing information.

4.  React Router Documentation (for useLocation).
    -   To potentially trigger re-renders or re-parsing based on URL changes, if the document content is dynamically loaded based on route parameters.

5.  General principles of Document Object Model (DOM) manipulation and rendering in React.
    -   Ensuring efficient and correct rendering of hierarchical content.

6.  Text parsing and Abstract Syntax Tree (AST) concepts.
    -   While not directly implementing an AST, the `parseLegalText` utility would likely draw upon principles of breaking down text into structured components (nodes) representing headings, paragraphs, lists, etc.

7.  Citation parsing and linking strategies.
    -   The `CitationLink` component and the `parseLegalText` utility need to identify patterns that represent legal citations (e.g., "1 U.S.C. § 1", "Public Law 111-161") and convert them into interactive elements. This involves regular expressions or more sophisticated natural language processing techniques.
*/