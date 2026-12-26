import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { HierarchyNode, TreeLayout } from 'd3';

// Define interfaces for the data structure
interface LegalNode {
  id: string;
  label: string;
  type: 'Executive Order' | 'Statute' | 'Regulation' | 'Case Law' | 'Constitutional Provision';
  description?: string;
  url?: string;
  children?: LegalNode[];
}

interface GraphProps {
  data: LegalNode;
  width?: number;
  height?: number;
}

const AuthorityGraph: React.FC<GraphProps> = ({ data, width = 960, height = 600 }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<{ visible: boolean; x: number; y: number; content: string }>({
    visible: false,
    x: 0,
    y: 0,
    content: '',
  });

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove(); // Clear previous renders

    const margin = { top: 20, right: 90, bottom: 30, left: 90 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // Use d3's tree layout
    const treeLayout: TreeLayout<LegalNode> = d3.tree().size([innerHeight, innerWidth]);

    // Convert the hierarchical data to a d3 tree structure
    const root: HierarchyNode<LegalNode> = d3.hierarchy(data);
    treeLayout(root);

    // Adjust node positions for better visualization (e.g., center the root)
    const xOffset = (innerWidth - (root.height * 100)) / 2; // Adjust multiplier as needed
    root.each(d => {
      d.y += xOffset;
    });

    // Add links (edges)
    const linkGenerator = d3.linkHorizontal<HierarchyNode<LegalNode>>()
      .x(d => d.y!)
      .y(d => d.x!);

    g.selectAll('.link')
      .data(root.links())
      .enter().append('path')
      .attr('class', 'link')
      .attr('d', linkGenerator)
      .attr('fill', 'none')
      .attr('stroke', '#ccc')
      .attr('stroke-width', 1.5);

    // Add nodes
    const nodes = g.selectAll('.node')
      .data(root.descendants())
      .enter().append('g')
      .attr('class', d => `node ${d.children ? 'node--internal' : 'node--leaf'}`)
      .attr('transform', d => `translate(${d.y},${d.x})`);

    // Node circles
    nodes.append('circle')
      .attr('r', 10)
      .attr('fill', d => {
        switch (d.data.type) {
          case 'Executive Order': return '#4CAF50'; // Green
          case 'Statute': return '#2196F3'; // Blue
          case 'Regulation': return '#FF9800'; // Orange
          case 'Case Law': return '#9C27B0'; // Purple
          case 'Constitutional Provision': return '#F44336'; // Red
          default: return '#9E9E9E'; // Grey
        }
      })
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .on('mouseover', (event, d) => {
        setTooltip({
          visible: true,
          x: event.pageX,
          y: event.pageY,
          content: `
            <strong>${d.data.label}</strong><br/>
            Type: ${d.data.type}<br/>
            ${d.data.description ? `Description: ${d.data.description.substring(0, 100)}${d.data.description.length > 100 ? '...' : ''}` : ''}
          `,
        });
      })
      .on('mouseout', () => {
        setTooltip({ visible: false, x: 0, y: 0, content: '' });
      })
      .on('click', (event, d) => {
        if (d.data.url) {
          window.open(d.data.url, '_blank');
        }
      });

    // Node labels
    nodes.append('text')
      .attr('dy', '.35em')
      .attr('x', d => d.children ? -13 : 13)
      .attr('text-anchor', d => d.children ? 'end' : 'start')
      .style('font-size', '12px')
      .style('fill', '#333')
      .text(d => d.data.label);

  }, [data, width, height]);

  return (
    <div style={{ position: 'relative' }}>
      <svg ref={svgRef} width={width} height={height}></svg>
      {tooltip.visible && (
        <div
          style={{
            position: 'absolute',
            left: `${tooltip.x}px`,
            top: `${tooltip.y}px`,
            transform: 'translate(10px, 10px)',
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            color: 'white',
            padding: '8px',
            borderRadius: '4px',
            fontSize: '12px',
            pointerEvents: 'none',
            zIndex: 10,
            maxWidth: '300px',
          }}
          dangerouslySetInnerHTML={{ __html: tooltip.content }}
        />
      )}
    </div>
  );
};

export default AuthorityGraph;

/*
 * Research Sources:
 *
 * 1. HOLC Guide to Legislative Drafting (Provided Text):
 *    - Forms of legislation (Bills, Joint Resolutions, Concurrent Resolutions, Simple Resolutions)
 *    - How Federal statutes are organized (Public Laws, Statutes at Large, United States Code)
 *    - Positive versus non-positive law titles of the U.S. Code
 *    - Organization within a bill (Sections, Subsections, Paragraphs, etc.)
 *    - General template for structuring content
 *    - Amending statutes (Freestanding vs. Amendatory)
 *    - Use of particular legislative provisions (Purposes, Findings, Authorizations, Effective Dates)
 *    - Conventions ("means" vs. "includes", "shall" vs. "may", singular preferred)
 *
 * 2. D3.js Documentation:
 *    - https://d3js.org/
 *    - Specifically, d3-hierarchy (for tree layouts) and d3-selection (for DOM manipulation).
 *    - d3.tree() and d3.linkHorizontal() are key for creating the graph structure.
 *
 * 3. React Documentation:
 *    - https://react.dev/
 *    - Hooks like `useEffect` and `useState` for managing component lifecycle and state.
 *    - `useRef` for accessing the SVG DOM element.
 *
 * 4. General Legal Drafting Principles:
 *    - Understanding the hierarchy of laws (Constitution > Statutes > Regulations > Executive Orders).
 *    - The role of case law in interpreting statutes and regulations.
 *    - The distinction between binding and non-binding legal instruments.
 *
 * 5. Executive Order Structure and Authority:
 *    - Executive Orders are directives issued by the President.
 *    - Their authority often stems from the Constitution, statutes enacted by Congress, or prior Executive Orders.
 *    - They can direct the actions of federal agencies and officials.
 *
 * 6. U.S. Code and Statutes at Large:
 *    - Understanding how laws are codified and published.
 *    - The importance of citing to the correct source (positive law vs. non-positive law titles).
 *
 * 7. Federal Regulations (Code of Federal Regulations - CFR):
 *    - Regulations are rules issued by executive agencies to implement statutes.
 *    - They have the force of law.
 *
 * 8. Case Law:
 *    - Judicial decisions that interpret laws and can set precedents.
 *
 * This component aims to visually represent the flow of authority, starting from a foundational source (like the Constitution or a statute) and branching down to more specific instruments like Executive Orders, regulations, and potentially relevant case law. The node types and colors are chosen to reflect common categories of legal authority. The interactive tooltips provide more detail and links to external resources where available.
 */