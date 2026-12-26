from fastapi import APIRouter, HTTPException, Body
from pydantic import BaseModel
from typing import List, Dict, Any

router = APIRouter()

class DirectiveAnalysisRequest(BaseModel):
    directive_text: str
    jurisdiction: str = "US Federal" # Default to US Federal, can be expanded

class AnalysisReport(BaseModel):
    directive_text: str
    jurisdiction: str
    legal_foundation: Dict[str, Any] # Placeholder for detailed legal analysis
    confidence_score: float
    recommendations: List[str]

# Placeholder for the actual analysis engine
# In a real application, this would involve complex NLP, legal database lookups, etc.
def analyze_directive(directive_text: str, jurisdiction: str) -> Dict[str, Any]:
    """
    Simulates the analysis of a directive to determine its legal foundation.
    This is a placeholder and would be replaced by a sophisticated legal analysis engine.
    """
    analysis_results = {
        "statutory_basis": [],
        "regulatory_basis": [],
        "constitutional_basis": [],
        "precedent_basis": [],
        "executive_orders": [],
        "other": []
    }

    # --- Simulation of analysis based on keywords and patterns ---
    # This is a highly simplified simulation. A real system would use
    # advanced techniques like legal ontologies, machine learning models trained
    # on legal texts, and access to legal databases.

    directive_lower = directive_text.lower()

    # Example: Identifying potential statutory references
    if "section" in directive_lower and ("title" in directive_lower or "act" in directive_lower):
        analysis_results["statutory_basis"].append({
            "reference": "Simulated Statute Reference (e.g., Section 101 of the XYZ Act)",
            "description": "Potential reference to a statutory provision.",
            "confidence": 0.7
        })
    elif "public law" in directive_lower:
        analysis_results["statutory_basis"].append({
            "reference": "Simulated Public Law Reference (e.g., Public Law 117-100)",
            "description": "Potential reference to a Public Law.",
            "confidence": 0.8
        })

    # Example: Identifying potential regulatory references
    if "regulation" in directive_lower or "code of federal regulations" in directive_lower or "cfr" in directive_lower:
        analysis_results["regulatory_basis"].append({
            "reference": "Simulated CFR Reference (e.g., 40 CFR Part 180)",
            "description": "Potential reference to a regulation.",
            "confidence": 0.75
        })

    # Example: Identifying potential constitutional references
    if "constitution" in directive_lower or "amendment" in directive_lower:
        analysis_results["constitutional_basis"].append({
            "reference": "Simulated Constitutional Clause (e.g., Commerce Clause)",
            "description": "Potential reference to a constitutional provision.",
            "confidence": 0.6
        })

    # Example: Identifying potential executive orders
    if "executive order" in directive_lower:
        analysis_results["executive_orders"].append({
            "reference": "Simulated Executive Order (e.g., E.O. 13985)",
            "description": "Potential reference to an Executive Order.",
            "confidence": 0.85
        })

    # --- General Conventions from HOLC Guide ---
    # This section simulates checking for adherence to drafting conventions.
    # A real system would parse the text and compare against rules.

    # "means" vs "includes"
    if "means" in directive_lower and "includes" in directive_lower:
        # This is a very crude check. A real system would analyze definitions.
        pass # No specific recommendation for now, just noting potential complexity

    # "shall" vs "may"
    if "shall not" in directive_lower:
        analysis_results["other"].append({
            "convention": "shall not",
            "description": "Use of 'shall not' for denial of right/power/privilege is mandatory and preferred.",
            "adherence": "Potentially good adherence, but context is key."
        })
    elif "may not" in directive_lower:
        analysis_results["other"].append({
            "convention": "may not",
            "description": "Use of 'may not' is mandatory and preferred for denying a right, power, or privilege.",
            "adherence": "Good adherence."
        })
    elif "shall" in directive_lower:
        analysis_results["other"].append({
            "convention": "shall",
            "description": "Indicates a mandatory action.",
            "adherence": "Context dependent."
        })
    elif "may" in directive_lower:
        analysis_results["other"].append({
            "convention": "may",
            "description": "Indicates a permitted action.",
            "adherence": "Context dependent."
        })

    # Singular preferred
    if "drivers may not" in directive_lower: # Example of ambiguous plural
        analysis_results["other"].append({
            "convention": "singular preferred",
            "description": "Ambiguity detected with plural usage ('drivers'). Consider singular ('A driver may not...').",
            "adherence": "Potential deviation."
        })

    # --- Confidence Score Calculation (Simplified) ---
    # This would be a complex calculation based on the number and strength of identified legal bases.
    total_confidence = 0
    count = 0
    for category, items in analysis_results.items():
        for item in items:
            if "confidence" in item:
                total_confidence += item["confidence"]
                count += 1
    confidence_score = (total_confidence / count) if count > 0 else 0.1 # Minimum score if no specific findings

    # --- Recommendations ---
    recommendations = []
    if not analysis_results["statutory_basis"] and not analysis_results["regulatory_basis"] and not analysis_results["constitutional_basis"]:
        recommendations.append("Consider explicitly stating the statutory or regulatory basis for this directive.")
    if "Potential deviation" in str(analysis_results.get("other", [])):
        recommendations.append("Review language for adherence to drafting conventions, particularly regarding singular vs. plural and mandatory vs. permissive language.")
    if confidence_score < 0.5:
        recommendations.append("Further legal research may be required to fully establish the directive's legal foundation.")

    return {
        "analysis_results": analysis_results,
        "confidence_score": confidence_score,
        "recommendations": recommendations
    }

@router.post("/analyze", response_model=AnalysisReport)
async def analyze_directive_endpoint(request: DirectiveAnalysisRequest = Body(...)):
    """
    Analyzes a proposed directive to determine its legal foundation and adherence to drafting conventions.

    This endpoint takes a directive text and jurisdiction as input and returns a report
    detailing the identified legal bases (statutory, regulatory, constitutional, etc.),
    a confidence score for the analysis, and recommendations for improvement.
    """
    try:
        # In a real system, this would call a sophisticated analysis engine.
        # For now, we use a placeholder function.
        analysis_output = analyze_directive(request.directive_text, request.jurisdiction)

        report = AnalysisReport(
            directive_text=request.directive_text,
            jurisdiction=request.jurisdiction,
            legal_foundation=analysis_output["analysis_results"],
            confidence_score=analysis_output["confidence_score"],
            recommendations=analysis_output["recommendations"]
        )
        return report

    except Exception as e:
        # Log the exception for debugging
        print(f"Error analyzing directive: {e}")
        raise HTTPException(status_code=500, detail="An internal error occurred during analysis.")

# --- Research Bibliography ---
# HOLC Guide to Legislative Drafting:
# - Forms of legislation
# - How Federal statutes are organized (Public Laws, Statutes at Large, US Code)
# - Positive versus non-positive law titles of the U.S. Code
# - Organization within a bill (sections, subsections, etc.)
# - General template for structuring content
# - Amending statutes (freestanding vs. amendatory, "inside/outside quotes")
# - Use of particular legislative provisions (purposes, findings, authorization of appropriations, effective date)
# - Three important conventions ("means" vs "includes", "shall" vs "may", singular preferred)
# - Sources and additional information (Manuals, Desk References)
#
# This code simulates adherence to some of these principles, particularly the conventions
# and the understanding of statutory organization. A full implementation would require
# deep integration with legal databases and advanced NLP.