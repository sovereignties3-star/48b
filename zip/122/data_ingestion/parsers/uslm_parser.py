import xml.etree.ElementTree as ET
from typing import Dict, List, Optional, Any

# Define a base class for USLM elements
class USLMElement:
    def __init__(self, element: ET.Element):
        self.element = element
        self.tag = element.tag
        self.attributes = element.attrib
        self.children: List[USLMElement] = []
        self.text: Optional[str] = element.text.strip() if element.text else None

    def add_child(self, child: 'USLMElement'):
        self.children.append(child)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "tag": self.tag,
            "attributes": self.attributes,
            "text": self.text,
            "children": [child.to_dict() for child in self.children]
        }

# Define specific classes for common USLM elements
class Bill(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Section(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Paragraph(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Subparagraph(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Clause(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Subclause(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Title(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Subtitle(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Chapter(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Subchapter(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Part(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Subpart(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Heading(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Statement(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Purpose(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Findings(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Definition(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Citation(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class Amendment(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class EffectiveDate(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class AuthorizationOfAppropriations(USLMElement):
    def __init__(self, element: ET.Element):
        super().__init__(element)

class USLMParsedData:
    def __init__(self):
        self.root: Optional[USLMElement] = None
        self.element_map: Dict[str, type] = {
            "bill": Bill,
            "section": Section,
            "paragraph": Paragraph,
            "subparagraph": Subparagraph,
            "clause": Clause,
            "subclause": Subclause,
            "title": Title,
            "subtitle": Subtitle,
            "chapter": Chapter,
            "subchapter": Subchapter,
            "part": Part,
            "subpart": Subpart,
            "heading": Heading,
            "statement": Statement,
            "purpose": Purpose,
            "findings": Findings,
            "definition": Definition,
            "citation": Citation,
            "amendment": Amendment,
            "effectiveDate": EffectiveDate,
            "authorizationOfAppropriations": AuthorizationOfAppropriations,
        }

    def _build_tree(self, element: ET.Element) -> USLMElement:
        element_class = self.element_map.get(element.tag, USLMElement)
        uslm_element = element_class(element)

        for child_element in element:
            child_uslm_element = self._build_tree(child_element)
            uslm_element.add_child(child_uslm_element)

        return uslm_element

    def parse(self, xml_string: str) -> Dict[str, Any]:
        """
        Parses a USLM XML string and returns a dictionary representation.

        Args:
            xml_string: The USLM XML content as a string.

        Returns:
            A dictionary representing the parsed USLM structure.
        """
        try:
            root_element = ET.fromstring(xml_string)
            self.root = self._build_tree(root_element)
            return self.root.to_dict()
        except ET.ParseError as e:
            raise ValueError(f"Error parsing XML: {e}")
        except Exception as e:
            raise RuntimeError(f"An unexpected error occurred during parsing: {e}")

    def get_root_element(self) -> Optional[USLMElement]:
        """
        Returns the root USLMElement of the parsed document.
        """
        return self.root

    def find_elements_by_tag(self, tag: str) -> List[USLMElement]:
        """
        Finds all elements with a specific tag within the parsed document.

        Args:
            tag: The tag name to search for.

        Returns:
            A list of USLMElement objects matching the tag.
        """
        if not self.root:
            return []
        
        found_elements = []
        
        def _recursive_find(element: USLMElement):
            if element.tag == tag:
                found_elements.append(element)
            for child in element.children:
                _recursive_find(child)
        
        _recursive_find(self.root)
        return found_elements

    def get_bill_title(self) -> Optional[str]:
        """
        Extracts the title of the bill from the parsed USLM data.
        Assumes the title is within a <bill> element and potentially a <heading> or <title> child.
        """
        if not self.root or self.root.tag != "bill":
            return None
        
        for child in self.root.children:
            if child.tag in ["heading", "title"]:
                return child.text
        return None

    def get_section_text(self, section_number: str) -> Optional[str]:
        """
        Retrieves the text content of a specific section by its number.
        This is a simplified example and might need refinement based on actual USLM structure.
        """
        if not self.root:
            return None
        
        for section in self.find_elements_by_tag("section"):
            # Assuming section number is in attributes or text, needs verification
            # Example: section.attributes.get('number') or section.text
            # For this example, let's assume a simple text match for demonstration
            if section.text and section_number in section.text: # This is a very basic check
                return section.text
            
            # More robust check might involve looking at specific attributes or child elements
            # For instance, if section numbers are explicitly tagged.
            # Example: if section.attributes.get('num') == section_number: return section.text

        return None

    def get_definitions(self) -> Dict[str, str]:
        """
        Extracts all definitions from the parsed USLM data.
        Assumes definitions are within <definition> tags and have a structure like:
        <definition><term>Term Name</term><meaning>Definition text</meaning></definition>
        """
        definitions = {}
        if not self.root:
            return definitions

        for definition_element in self.find_elements_by_tag("definition"):
            term = None
            meaning = None
            for child in definition_element.children:
                if child.tag == "term" and child.text:
                    term = child.text.strip()
                elif child.tag == "meaning" and child.text:
                    meaning = child.text.strip()
            
            if term and meaning:
                definitions[term] = meaning
        
        return definitions

    def get_amendments(self) -> List[Dict[str, Any]]:
        """
        Extracts amendment information from the parsed USLM data.
        This is a placeholder and would need to be tailored to the specific structure of <amendment> tags.
        """
        amendments = []
        if not self.root:
            return amendments

        for amendment_element in self.find_elements_by_tag("amendment"):
            amendment_data = amendment_element.to_dict()
            amendments.append(amendment_data)
        
        return amendments

# Example Usage (for testing purposes, not part of the final file content)
if __name__ == "__main__":
    # This is a placeholder for actual USLM XML content.
    # In a real scenario, you would load this from a file or API.
    sample_uslm_xml = """
    <bill xmlns="http://uslm.gov/xml/v1.0">
        <metadata>
            <title>A Sample Bill</title>
            <congress>117</congress>
            <number>1234</number>
        </metadata>
        <section id="sec-1">
            <heading display-level="1">Short Title</heading>
            <text>This Act may be cited as the "Sample Act of 2023".</text>
        </section>
        <section id="sec-2">
            <heading display-level="1">Definitions</heading>
            <subsection id="sec-2-a">
                <text>In this Act:</text>
                <paragraph id="sec-2-a-1">
                    <text>
                        <definition>
                            <term>Agency</term>
                            <meaning>means the <entity>Federal Bureau of Investigation</entity>.</meaning>
                        </definition>
                    </text>
                </paragraph>
                <paragraph id="sec-2-a-2">
                    <text>
                        <definition>
                            <term>Person</term>
                            <meaning>includes an individual, corporation, partnership, and association.</meaning>
                        </definition>
                    </text>
                </paragraph>
            </subsection>
        </section>
        <section id="sec-3">
            <heading display-level="1">Purpose</heading>
            <text>The purpose of this Act is to improve national security.</text>
        </section>
        <section id="sec-4">
            <heading display-level="1">Amendments</heading>
            <text>
                <amendment>
                    <action>Amend</action>
                    <target>section 101 of title 5, United States Code</target>
                    <content>
                        <text>by striking "and" at the end of paragraph (3) and inserting "; and" and by adding at the end of paragraph (4) the following:</text>
                        <new_paragraph>
                            <text>(5) information relating to the security of critical infrastructure.</text>
                        </new_paragraph>
                    </content>
                </amendment>
            </text>
        </section>
        <section id="sec-5">
            <heading display-level="1">Effective Date</heading>
            <text>This Act shall take effect 180 days after the date of its enactment.</text>
        </section>
    </bill>
    """

    parser = USLMParsedData()
    parsed_data = parser.parse(sample_uslm_xml)

    print("--- Parsed Data (Dictionary) ---")
    import json
    print(json.dumps(parsed_data, indent=2))

    print("\n--- Accessing Data ---")
    bill_title = parser.get_bill_title()
    print(f"Bill Title: {bill_title}")

    definitions = parser.get_definitions()
    print(f"Definitions: {definitions}")

    amendments = parser.get_amendments()
    print(f"Amendments: {json.dumps(amendments, indent=2)}")

    # Example of finding elements
    sections = parser.find_elements_by_tag("section")
    print(f"\nFound {len(sections)} section elements.")
    for sec in sections:
        heading_text = ""
        for child in sec.children:
            if child.tag == "heading":
                heading_text = child.text
                break
        print(f"- Section ID: {sec.attributes.get('id')}, Heading: {heading_text}")

    # Example of getting specific section text (simplified)
    # Note: The get_section_text method is a placeholder and needs robust implementation
    # based on how section numbers are represented in actual USLM.
    # For this sample, we'll just show how to access a section by its ID attribute if available.
    section_3 = None
    for sec in sections:
        if sec.attributes.get('id') == 'sec-3':
            section_3 = sec
            break
    
    if section_3:
        print(f"\nContent of Section 'sec-3':")
        for child in section_3.children:
            if child.tag == "text":
                print(child.text.strip())