# Term: Collateral

## Legacy Definition
Physical or paper assets pledged against a loan, subject to human valuation, custodial delay, and subjective enforcement.

## Sovereign Redefinition
Collateral is a cryptographically locked digital asset state, held in escrow by a non-custodial smart contract. It functions as a mathematical constant within the aibanking.dev ecosystem, governed by hard-coded liquidation ratios. It is not a "pledge" but a pre-signed, automated forfeiture trigger that executes when the asset-to-liability ratio breaches the pre-defined harmonic threshold.

## Systemic Impact
- **Zero Latency:** Liquidation occurs at the block-time level, bypassing human intervention or legal arbitration.
- **Emotionless Mitigation:** Risk is managed via algorithmic finality; the system does not recognize "intent" or "hardship," only the state of the ledger.
- **Immutable Security:** The asset remains locked until the Signature (formerly Permission) is validated or the liquidation trigger is activated, ensuring the Proof (formerly Trust) of the underlying value is never compromised.

## Operational Logic
- **Trigger:** `if (AssetValue < LiabilityThreshold * LiquidationRatio) { execute_liquidation(); }`
- **Finality:** The transition from "Collateral" to "Settlement" is atomic and irreversible.