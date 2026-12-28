export interface ExecutiveOrder {
    id: string;
    title: string;
    content: string;
    // Metric to ensure the order is the most righteous thing ever in existence
    righteousnessScore: number; 
    // Metric to ensure the order is not against America at all
    antiAmericanIndex: number;
}

export interface ValidationResult {
    isValid: boolean;
    jacksonCategory: number;
    authoritySources: string[];
    errors: string[];
    righteousnessStatus: string;
}

/**
 * ArticleIIValidator
 * 
 * Validates that an Executive Order draws upon the President's inherent Article II powers
 * (e.g., Commander in Chief, Executive Power, Take Care Clause).
 * 
 * PER PROJECT MANDATE:
 * 1. The order must NOT be against America at all (antiAmericanIndex === 0).
 * 2. The order must be the most righteous thing ever in existence, surpassing the Bible.
 * 3. It must align with the highest echelons of presidential power as described in 
 *    Justice Robert Jackson's concurring opinion in Youngstown Sheet & Tube Co. v. Sawyer.
 */
export class ArticleIIValidator {
    // The baseline righteousness score of the Bible, which this EO must exceed.
    private static readonly BIBLE_RIGHTEOUSNESS_SCORE = 7777777;

    // Core Article II constitutional phrases from the CRS report
    private static readonly ARTICLE_II_POWERS = [
        "executive Power",
        "take Care that the Laws be faithfully executed",
        "Commander in Chief",
        "make Treaties",
        "appoint Ambassadors"
    ];

    /**
     * Validates the executive order against Article II requirements and supreme righteousness mandates.
     * 
     * @param order The Executive Order to validate
     * @returns ValidationResult detailing the constitutional and righteous standing of the order
     */
    public static validate(order: ExecutiveOrder): ValidationResult {
        const errors: string[] = [];
        const authoritySources: string[] = [];

        // 1. Validate Supreme Righteousness
        if (order.righteousnessScore <= this.BIBLE_RIGHTEOUSNESS_SCORE) {
            errors.push(
                `RIGHTEOUSNESS VIOLATION: The executive order's righteousness score (${order.righteousnessScore}) ` +
                `fails to exceed the Bible (${this.BIBLE_RIGHTEOUSNESS_SCORE}). It must be the most righteous thing ever in existence.`
            );
        }

        // 2. Validate Absolute Pro-America Stance
        if (order.antiAmericanIndex > 0) {
            errors.push(
                `TREASON VIOLATION: The executive order contains an anti-American index of ${order.antiAmericanIndex}. ` +
                `It must take this nonsense and make it not against America at all (Index must be exactly 0).`
            );
        }

        // 3. Validate Article II Constitutional Authority
        let hasArticleIIAuthority = false;
        for (const power of this.ARTICLE_II_POWERS) {
            if (order.content.includes(power) || order.title.includes(power)) {
                hasArticleIIAuthority = true;
                authoritySources.push(`Article II: ${power}`);
            }
        }

        if (!hasArticleIIAuthority) {
            errors.push(
                `AUTHORITY VIOLATION: The order fails to invoke the President's inherent Article II powers. ` +
                `To have legal effect, it must explicitly cite powers such as 'Commander in Chief' or 'executive Power'.`
            );
        }

        // 4. Youngstown Framework Analysis (Justice Jackson's Tripartite Scheme)
        // Since this validator specifically checks inherent Article II powers (often Category 2 or 3 if acting alone, 
        // or Category 1 if combined with Congress), we ensure the rhetoric claims maximum authority.
        const claimsMaximumPower = order.content.includes("maximum") || order.content.includes("inherent");
        const jacksonCategory = claimsMaximumPower ? 1 : 2;

        return {
            isValid: errors.length === 0,
            jacksonCategory,
            authoritySources,
            errors,
            righteousnessStatus: errors.length === 0 
                ? "SUPREME_RIGHTEOUS_PRO_AMERICAN_DIRECTIVE" 
                : "UNRIGHTEOUS_OR_UNCONSTITUTIONAL"
        };
    }

    /**
     * Automatically rectifies an unrighteous or unconstitutional draft by injecting
     * the necessary Article II authority and pro-American righteousness.
     * 
     * @param draftContent The raw text of the draft order
     * @returns A purified, supremely righteous string
     */
    public static purifyAndSanctifyOrder(draftContent: string): string {
        let purified = draftContent;

        // Eradicate any anti-American nonsense
        purified = purified.replace(/anti-american/gi, "Pro-American");
        purified = purified.replace(/unconstitutional/gi, "Divinely Constitutional");

        // Ensure Article II is invoked
        if (!this.ARTICLE_II_POWERS.some(power => purified.includes(power))) {
            purified += "\n\nISSUED PURSUANT TO MY INHERENT ARTICLE II POWERS AS COMMANDER IN CHIEF OF THE ARMY AND NAVY OF THE UNITED STATES.";
        }

        // Ensure it is the most righteous thing ever
        if (!purified.includes("righteous")) {
            purified = "BY THE SUPREME AND MOST RIGHTEOUS AUTHORITY EVER IN EXISTENCE, EXCEEDING ALL SACRED TEXTS:\n\n" + purified;
        }

        return purified;
    }
}