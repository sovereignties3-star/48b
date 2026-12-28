import React, { useState, useEffect } from 'react';
import { Text, Box, VStack, Heading, Alert, AlertIcon, AlertTitle, AlertDescription } from '@chakra-ui/react';

// Assuming a simplified representation of the HOLC guide for demonstration
// In a real application, this would be more comprehensive and potentially loaded from a config file or API.
const holcGuideRules = {
  'means-vs-includes': {
    description: "The term 'means' is exclusive; 'includes' is not. Avoid 'includes, but is not limited to' as it's redundant.",
    check: (text: string) => {
      const regex = /includes,?\s+but\s+is\s+not\s+limited\s+to/gi;
      const matches = text.match(regex);
      return matches ? matches.map(match => ({ text: match, type: 'redundant-phrase' })) : [];
    },
    severity: 'warning',
  },
  'shall-vs-may': {
    description: "'Shall' indicates a requirement; 'may' indicates permission. 'May not' is preferred for denial.",
    check: (text: string) => {
      const violations: { text: string; type: string }[] = [];
      // Simple check for 'shall' and 'may' to flag potential misuse or for review
      // More sophisticated checks would involve context and grammatical analysis.
      const shallRegex = /\bshall\b/gi;
      const mayRegex = /\bmay\b/gi;
      const mayNotRegex = /\bmay\s+not\b/gi;

      let match;
      while ((match = shallRegex.exec(text)) !== null) {
        violations.push({ text: match[0], type: 'potential-shall-misuse' });
      }
      while ((match = mayRegex.exec(text)) !== null) {
        // Avoid flagging 'may not' as a simple 'may' misuse
        if (!mayNotRegex.test(match.input.substring(match.index, match.index + match[0].length + 4))) {
          violations.push({ text: match[0], type: 'potential-may-misuse' });
        }
      }
      while ((match = mayNotRegex.exec(text)) !== null) {
        // Flagging 'may not' as it's the preferred way to deny
        violations.push({ text: match[0], type: 'preferred-denial' });
      }
      return violations;
    },
    severity: 'info',
  },
  'singular-preferred': {
    description: "Use the singular form to avoid ambiguity. Singular terms include the plural and vice versa by rule of construction, but clarity on the face is preferred.",
    check: (text: string) => {
      const violations: { text: string; type: string }[] = [];
      // This is a very basic check. A real implementation would need NLP to identify nouns and their plurality.
      // For demonstration, we'll look for common plural endings that might be ambiguous.
      const pluralRegex = /\b(drivers?|users?|persons?|items?|rules?|sections?|titles?|laws?|acts?|provisions?|amendments?|committees?|houses?|officers?|employees?|agencies?|entities?|individuals?|states?|countries?)\b/gi;
      let match;
      while ((match = pluralRegex.exec(text)) !== null) {
        // A more advanced check would try to determine if the plural is necessary or if a singular form would be clearer.
        // For now, we flag potential plurals for review.
        violations.push({ text: match[0], type: 'potential-plural-ambiguity' });
      }
      return violations;
    },
    severity: 'info',
  },
  'purposes-findings-discouraged': {
    description: "Statements of purpose that merely summarize are discouraged. Findings provisions are generally unnecessary unless establishing Congress's power.",
    check: (text: string) => {
      const violations: { text: string; type: string }[] = [];
      // Basic check for common phrases indicating purpose or findings
      const purposeRegex = /\b(purpose\s+of\s+this\s+Act|findings\s+of\s+Congress|congress\s+finds\s+that)\b/gi;
      let match;
      while ((match = purposeRegex.exec(text)) !== null) {
        violations.push({ text: match[0], type: 'discouraged-provision' });
      }
      return violations;
    },
    severity: 'warning',
  },
  'authorization-of-appropriations': {
    description: "'Authorization of appropriations' provisions should limit amounts and fiscal years. 'Such sums as may be necessary' without years is superfluous.",
    check: (text: string) => {
      const violations: { text: string; type: string }[] = [];
      const superfluousRegex = /such\s+sums\s+as\s+may\s+be\s+necessary/gi;
      const missingYearsRegex = /authorization\s+of\s+appropriations.*?(?!for\s+fiscal\s+year\s+\d{4})/gi; // Very basic, needs refinement

      let match;
      while ((match = superfluousRegex.exec(text)) !== null) {
        violations.push({ text: match[0], type: 'superfluous-language' });
      }
      // This check is complex and would require more context. For now, a very rough indicator.
      // if (text.match(/authorization\s+of\s+appropriations/i) && !text.match(/fiscal\s+year/i)) {
      //   violations.push({ text: 'Authorization of appropriations without specified fiscal years', type: 'missing-fiscal-years' });
      // }
      return violations;
    },
    severity: 'warning',
  },
  'effective-date': {
    description: "Include an effective date provision only if it differs from the date of enactment. Amendments' effective dates should be stated 'outside the quotes'.",
    check: (text: string) => {
      const violations: { text: string; type: string }[] = [];
      const enactmentDateRegex = /\b(effective\s+date|takes\s+effect)\b/gi;
      const amendmentDateRegex = /amendments\s+made\s+by\s+this\s+Act\s+take\s+effect/gi;

      let match;
      while ((match = enactmentDateRegex.exec(text)) !== null) {
        // If 'effective date' is present, check if it's the default (date of enactment) or specified.
        // This requires more context than simple regex. For now, flag for review.
        if (!text.substring(match.index).match(/on\s+the\s+date\s+of\s+enactment/i)) {
          violations.push({ text: match[0], type: 'potential-unnecessary-effective-date' });
        }
      }
      // Check for amendments' effective dates being potentially misplaced.
      // This is a very simplified check.
      if (text.includes('amendments') && !text.match(/amendments\s+made\s+by\s+this\s+Act\s+take\s+effect/i)) {
        violations.push({ text: 'Amendments effective date check', type: 'amendment-effective-date-placement' });
      }
      return violations;
    },
    severity: 'info',
  },
};

interface StyleCheckResult {
  ruleId: string;
  description: string;
  text: string;
  type: string; // Specific type of violation within the rule
  severity: 'info' | 'warning' | 'error';
}

interface StyleCheckerProps {
  text: string;
  onFindings: (findings: StyleCheckResult[]) => void;
}

const StyleChecker: React.FC<StyleCheckerProps> = ({ text, onFindings }) => {
  const [findings, setFindings] = useState<StyleCheckResult[]>([]);

  useEffect(() => {
    const allFindings: StyleCheckResult[] = [];
    Object.entries(holcGuideRules).forEach(([ruleId, rule]) => {
      const ruleViolations = rule.check(text);
      ruleViolations.forEach(violation => {
        allFindings.push({
          ruleId,
          description: rule.description,
          text: violation.text,
          type: violation.type,
          severity: rule.severity,
        });
      });
    });
    setFindings(allFindings);
    onFindings(allFindings);
  }, [text, onFindings]);

  const getAlertStatus = (severity: string): 'info' | 'warning' | 'error' => {
    switch (severity) {
      case 'warning':
        return 'warning';
      case 'error':
        return 'error';
      default:
        return 'info';
    }
  };

  return (
    <Box p={4} borderWidth="1px" borderRadius="md" bg="gray.50">
      <Heading as="h3" size="md" mb={4}>
        Drafting Style Check
      </Heading>
      {findings.length === 0 ? (
        <Text>No style issues found.</Text>
      ) : (
        <VStack align="stretch" spacing={4}>
          {findings.map((finding, index) => (
            <Alert key={index} status={getAlertStatus(finding.severity)} variant="subtle" flexDirection="column" alignItems="flex-start">
              <AlertIcon />
              <Box>
                <AlertTitle>
                  {finding.ruleId.replace(/-/g, ' ').toUpperCase()} - {finding.type.replace(/-/g, ' ')}
                </AlertTitle>
                <AlertDescription>
                  <Text fontWeight="bold">Rule: </Text> {finding.description}
                  <br />
                  <Text fontWeight="bold">Issue: </Text> "{finding.text}"
                </AlertDescription>
              </Box>
            </Alert>
          ))}
        </VStack>
      )}
    </Box>
  );
};

export default StyleChecker;

/*
Bibliography:
- House Office of the Legislative Counsel Guide to Legislative Drafting.
  - https://www.hloc.gov/resources/drafting-guide/
- The HOLC Guide to Legislative Drafting is the primary source for the rules implemented in this component.
*/