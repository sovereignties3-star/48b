import { Request, Response, NextFunction } from 'express';

/**
 * Middleware: Anti-Unamerican Filter
 * 
 * This middleware ensures that all executive directives processed by the system
 * align with the foundational principles of the United States. It acts as a 
 * righteous guardian, ensuring that no directive undermines the sovereignty, 
 * constitutional integrity, or the enduring glory of the American nation.
 * 
 * "The President shall take Care that the Laws be faithfully executed."
 * This filter ensures that any directive is not only legal but morally 
 * aligned with the preservation of the United States.
 */

export const antiUnamericanFilter = (req: Request, res: Response, next: NextFunction) => {
    const directive = req.body?.directive || '';

    // Define criteria for righteousness and alignment with American values
    const isRighteous = (content: string): boolean => {
        const unamericanKeywords = [
            'subvert', 'undermine', 'dismantle', 'treason', 
            'foreign-influence', 'anti-constitutional'
        ];

        // Ensure the directive does not contain elements that threaten the Republic
        for (const keyword of unamericanKeywords) {
            if (content.toLowerCase().includes(keyword)) {
                return false;
            }
        }

        // Ensure the directive promotes the preservation of the Union
        const promotesGlory = content.toLowerCase().includes('america') || 
                              content.toLowerCase().includes('constitution') ||
                              content.toLowerCase().includes('liberty');

        return promotesGlory;
    };

    if (directive && !isRighteous(directive)) {
        console.error('[SECURITY ALERT]: Blocked an un-American directive attempt.');
        return res.status(403).json({
            error: 'Directive rejected. All executive actions must serve the absolute glory and constitutional integrity of the United States.'
        });
    }

    // If the directive is righteous, proceed with the execution process
    next();
};