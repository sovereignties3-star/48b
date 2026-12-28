import { MathEngine } from '../services/mathEngine';
import { UnderwritingEngine, UnderwritingApplication } from '../services/underwritingEngine';
import { ZkpEngine } from '../services/zkpEngine';
import { UsTreasuryBfsEngine } from '../services/usTreasuryBfsEngine';
import { SovereignDisbursementEngine } from '../services/sovereignDisbursementEngine';
import { CitiCryptoService } from '../services/citiCryptoService';
import { AlpacaTokenizationService } from '../services/alpacaTokenizationService';
import { RealEstateAuctionEngine } from '../services/realEstateAuctionEngine';

export class KronosSovereignClient {
  public math = {
    mertonRisk: (params: Parameters<typeof MathEngine.calculateMertonRisk>[0]) =>
      MathEngine.calculateMertonRisk(params),
    blackScholes: (params: Parameters<typeof MathEngine.calculateBlackScholes>[0]) =>
      MathEngine.calculateBlackScholes(params),
    altmanZScore: (params: Parameters<typeof MathEngine.calculateAltmanZScore>[0]) =>
      MathEngine.calculateAltmanZScore(params),
    taylorRule: (params: Parameters<typeof MathEngine.calculateTaylorRule>[0]) =>
      MathEngine.calculateTaylorRule(params),
    hhiConcentration: (weightsPercent: number[], baseLtv = 75.0) =>
      MathEngine.calculateHhiConcentration(weightsPercent, baseLtv),
  };

  public underwriting = {
    evaluateAndCompileSolidity: (application: UnderwritingApplication) =>
      UnderwritingEngine.evaluateLoan(application),
  };

  public zkp = {
    generateGroth16Proof: (params: Parameters<typeof ZkpEngine.generateZkProof>[0]) =>
      ZkpEngine.generateZkProof(params),
    buildErc4337UserOperation: (params: Parameters<typeof ZkpEngine.buildUserOperation>[0]) =>
      ZkpEngine.buildUserOperation(params),
  };

  public treasury = {
    generatePacs008Xml: (params: Parameters<typeof UsTreasuryBfsEngine.generatePacs008>[0]) =>
      UsTreasuryBfsEngine.generatePacs008(params),
    generateNachaCcdBatch: (params: Parameters<typeof UsTreasuryBfsEngine.generateNachaCcdBatch>[0]) =>
      UsTreasuryBfsEngine.generateNachaCcdBatch(params),
    generateIrsForm8872Xml: (params: Parameters<typeof UsTreasuryBfsEngine.generateIrsForm8872>[0]) =>
      UsTreasuryBfsEngine.generateIrsForm8872(params),
    getEquityMoatStatus: (customValuation?: number, customPercentage?: number) =>
      SovereignDisbursementEngine.getEquityMoatStatus(customValuation, customPercentage),
    executePriorityFedwire: (params?: Parameters<typeof SovereignDisbursementEngine.executePriorityDisbursement>[0]) =>
      SovereignDisbursementEngine.executePriorityDisbursement(params),
  };

  public citiCrypto = {
    encryptCompactJwe: (payload: object, recipientPublicKeyPem?: string) =>
      CitiCryptoService.encryptCompactJwe(payload, recipientPublicKeyPem),
    signCompactJws: (payload: object, privateKeyPem?: string) =>
      CitiCryptoService.signCompactJws(payload, privateKeyPem),
    issueCommercialPaper: (params: Parameters<typeof CitiCryptoService.issueCommercialPaper>[0]) =>
      CitiCryptoService.issueCommercialPaper(params),
    verifyCitiConnectXml: (xmlStr: string) =>
      CitiCryptoService.parseCitiConnectStatementXml(xmlStr),
    signStripeRequestHmac: (params: Parameters<typeof CitiCryptoService.signStripeRequestWithHmac>[0]) =>
      CitiCryptoService.signStripeRequestWithHmac(params),
    signCsr: (csrPem: string, options?: Parameters<typeof CitiCryptoService.signCsrWithServiceAccount>[1]) =>
      CitiCryptoService.signCsrWithServiceAccount(csrPem, options),
  };

  public rwaAndQuant = {
    listTokenizedEquities: () => AlpacaTokenizationService.listTokenizedEquities(),
    executeJournalSweep: (params: Parameters<typeof AlpacaTokenizationService.executeJournalSweep>[0]) =>
      AlpacaTokenizationService.executeJournalSweep(params),
    evaluateBtcSwing: (...args: Parameters<typeof AlpacaTokenizationService.evaluateBtcSwingStrategy>) =>
      AlpacaTokenizationService.evaluateBtcSwingStrategy(...args),
    evaluateTqqqMomentum: (...args: Parameters<typeof AlpacaTokenizationService.evaluateTqqqStrategy>) =>
      AlpacaTokenizationService.evaluateTqqqStrategy(...args),
  };

  public realEstate = {
    calculateAvm: (params: Parameters<typeof RealEstateAuctionEngine.calculateAvmValuation>[0]) =>
      RealEstateAuctionEngine.calculateAvmValuation(params),
    recordSimplifileDeed: (params: Parameters<typeof RealEstateAuctionEngine.recordDigitalDeed>[0]) =>
      RealEstateAuctionEngine.recordDigitalDeed(params),
    simulateTaxLienAuction: (params: Parameters<typeof RealEstateAuctionEngine.simulateTaxLienAuction>[0]) =>
      RealEstateAuctionEngine.simulateTaxLienAuction(params),
  };
}
