import spacy
from spacy.tokens import Doc
from typing import List, Dict, Any

# Load the spaCy model. Consider a larger model for better accuracy if needed.
# For example, 'en_core_web_lg' or 'en_core_web_trf'
try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    print("Downloading en_core_web_sm model...")
    spacy.cli.download("en_core_web_sm")
    nlp = spacy.load("en_core_web_sm")

class NLPProcessor:
    """
    A service for Natural Language Processing tasks. It uses libraries like spaCy
    to perform named entity recognition (to find citations), text classification,
    and summarization on legal documents.
    """

    def __init__(self):
        """
        Initializes the NLPProcessor with a spaCy language model.
        """
        self.nlp = nlp

    def process_document(self, text: str) -> Doc:
        """
        Processes the input text using the spaCy pipeline.

        Args:
            text: The legal document text to process.

        Returns:
            A spaCy Doc object containing the processed text and its annotations.
        """
        return self.nlp(text)

    def extract_citations(self, doc: Doc) -> List[Dict[str, Any]]:
        """
        Extracts potential legal citations from a processed spaCy Doc object.
        This is a basic implementation and may require refinement based on
        specific citation formats.

        Args:
            doc: A spaCy Doc object.

        Returns:
            A list of dictionaries, where each dictionary represents a found citation
            and its details (e.g., text, start_char, end_char).
        """
        citations = []
        # This is a simplified approach. Real-world legal citation extraction
        # often requires more sophisticated pattern matching or dedicated libraries.
        # We'll look for patterns that resemble common legal citations.
        # Example patterns: Public Law numbers (e.g., Public Law 111-161),
        # Statutes at Large (e.g., 110 Stat. 3662), U.S. Code (e.g., 49 U.S.C. 32901)
        # and common abbreviations.

        # Regex for common citation patterns
        # This regex is a starting point and might need significant expansion
        # to cover all variations.
        citation_patterns = [
            r"Public Law \d+-\d+",  # e.g., Public Law 111-161
            r"\d+ Stat\. \d+",      # e.g., 110 Stat. 3662
            r"\d+ U\.S\.C\. \d+",   # e.g., 49 U.S.C. 32901
            r"\d+ U\.S\.C\. App\.", # e.g., 18 U.S.C. App.
            r"\d+ U\.S\.C\. \d+ note", # e.g., 28 U.S.C. 2461 note
            r"H\.R\. \d+",          # e.g., H.R. 2568
            r"H\.J\. Res\. \d+",    # e.g., H.J. Res. 52
            r"S\. Con\. Res\. \d+", # e.g., S. Con. Res. 70
            r"H\. Res\. \d+",       # e.g., H. Res. 88
            r"section \d+ of the .*? Act of \d{4}", # e.g., section 102 of the Family and Medical Leave Act of 1993
            r"section \d+ of title \d+, United States Code", # e.g., section 104 of title 1, United States Code
        ]

        import re
        for pattern in citation_patterns:
            for match in re.finditer(pattern, doc.text):
                citations.append({
                    "text": match.group(0),
                    "start_char": match.start(),
                    "end_char": match.end()
                })

        # spaCy's NER can also identify entities that might be citations,
        # though it's not specifically trained for legal citations out-of-the-box.
        # We can augment our findings with entities that look like citations.
        for ent in doc.ents:
            # Heuristic: If an entity is labeled as LAW, ORG, or FACILITY and
            # its text resembles a citation pattern, consider it.
            # This is highly experimental and needs tuning.
            if ent.label_ in ["LAW", "ORG", "FACILITY"]:
                is_potential_citation = False
                for pattern in citation_patterns:
                    if re.fullmatch(pattern, ent.text):
                        is_potential_citation = True
                        break
                if is_potential_citation:
                    # Avoid duplicates if already found by regex
                    if not any(c['start_char'] == ent.start_char and c['end_char'] == ent.end_char for c in citations):
                        citations.append({
                            "text": ent.text,
                            "start_char": ent.start_char,
                            "end_char": ent.end_char,
                            "label": ent.label_ # spaCy's label
                        })

        # Sort citations by their appearance in the text
        citations.sort(key=lambda x: x['start_char'])
        return citations

    def classify_text(self, text: str, categories: List[str]) -> Dict[str, float]:
        """
        Classifies the input text into one or more predefined categories.
        This is a placeholder for a more sophisticated text classification model.
        For a production system, you would train a model (e.g., using scikit-learn,
        TensorFlow, or PyTorch) on labeled legal documents.

        Args:
            text: The text to classify.
            categories: A list of possible categories.

        Returns:
            A dictionary where keys are category names and values are confidence scores.
            (Placeholder implementation returns random scores).
        """
        import random
        print(f"Placeholder: Text classification for categories: {categories}")
        # In a real scenario, you would load a trained classifier and predict.
        # For demonstration, we'll return random scores.
        scores = {cat: random.random() for cat in categories}
        # Normalize scores to sum to 1 (optional, but common for probabilities)
        total_score = sum(scores.values())
        if total_score > 0:
            scores = {cat: score / total_score for cat, score in scores.items()}
        return scores

    def summarize_text(self, text: str, max_length: int = 150, min_length: int = 30) -> str:
        """
        Generates a summary of the input text.
        This is a placeholder for a more sophisticated summarization model.
        For a production system, you would use libraries like `transformers`
        with pre-trained summarization models (e.g., BART, T5).

        Args:
            text: The text to summarize.
            max_length: The maximum length of the summary.
            min_length: The minimum length of the summary.

        Returns:
            A string containing the generated summary.
        """
        print(f"Placeholder: Text summarization for text of length {len(text)}")
        # In a real scenario, you would use a summarization model.
        # For demonstration, we'll return a truncated version of the text.
        if len(text) <= max_length:
            return text
        else:
            # Simple truncation, not a true summary.
            # A real summarizer would identify key sentences/phrases.
            summary = text[:max_length]
            # Try to end on a word boundary
            last_space = summary.rfind(' ')
            if last_space != -1:
                summary = summary[:last_space]
            return summary + "..."

# Example Usage (for testing purposes, not part of the final service code)
if __name__ == "__main__":
    processor = NLPProcessor()

    sample_text = """
    The House Office of the Legislative Counsel Guide to Legislative Drafting.
    The purpose of this online guide is to provide an overview of the drafting style
    and conventions used by the House Office of the Legislative Counsel in order to
    facilitate communication and collaboration between the attorneys of the Office
    and their clients. For a concise overview of many of the topics discussed in this
    online guide, please see our Quick Guide.

    Section 102(a)(1) of the Family and Medical Leave Act of 1993 (29 U.S.C. 2612)
    is amended by striking "and" at the end of paragraph (1) and inserting "; and".
    This amendment is effective on the date of enactment. Public Law 111-161
    was the 161st law enacted during the 111th Congress.

    A bill or joint resolution to become law, section 7 of article I of the Constitution
    requires that it pass both houses of Congress and be presented to the President.
    It will become law if the President signs it, if the President vetoes it and
    Congress overrides the veto by a two-thirds vote, or if ten days pass without
    any action by the President (while Congress is in session).

    The term 'means' is exclusive while 'includes' is not. If a definition says that
    "the term ‘X' means A, B, and C", then X means only A, B, and C and cannot also
    mean D or E. If a definition says that "the term ‘X' includes A, B, and C",
    then X must include A, B, and C, but it may also include D or E, or both.
    Thus, the phrase "includes, but is not limited to" is redundant.
    """

    print("--- Processing Document ---")
    doc = processor.process_document(sample_text)
    print("Document processed successfully.")

    print("\n--- Extracting Citations ---")
    citations = processor.extract_citations(doc)
    if citations:
        for citation in citations:
            print(f"- {citation['text']} (Start: {citation['start_char']}, End: {citation['end_char']})")
    else:
        print("No citations found.")

    print("\n--- Classifying Text ---")
    categories_to_classify = ["Legislation", "Legal Analysis", "Policy Recommendation"]
    classification_results = processor.classify_text(sample_text, categories_to_classify)
    print("Classification Results:", classification_results)

    print("\n--- Summarizing Text ---")
    summary = processor.summarize_text(sample_text, max_length=100, min_length=20)
    print("Summary:", summary)

    # Example of a very short text for summarization
    short_text = "This is a very short document."
    short_summary = processor.summarize_text(short_text)
    print(f"\nSummary of short text: '{short_text}' -> '{short_summary}'")