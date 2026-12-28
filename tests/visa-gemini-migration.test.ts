import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { DEFAULT_GEMINI_MODEL, extractJsonText } from "../api/utils/geminiClient.ts";
import { VisaPaymentService } from "../api/VisaPaymentService.ts";
import { VisaSupplierService } from "../api/VisaSupplierService.ts";
import { VisaPayService } from "../api/VisaPayService.ts";
import { VisaGeminiBridge } from "../api/VisaGeminiBridge.ts";
import { VisaProxyPoolService } from "../api/VisaProxyPoolService.ts";
import { VisaDcvv2GeminiBridge } from "../api/VisaDcvv2GeminiBridge.ts";
import { store as visaBuyerStore } from "../api/visa-buyer.ts";

const MIGRATED_FILES = [
  "api/VisaPaymentService.ts",
  "api/VisaSupplierService.ts",
  "api/visa-buyer.ts",
  "api/VisaDcvv2GeminiBridge.ts",
  "api/VisaPayService.ts",
  "api/VisaGeminiBridge.ts",
  "api/VisaProxyPoolService.ts",
];

test("package.json removes @google/generative-ai and retains @google/genai", () => {
  const pkg = JSON.parse(fs.readFileSync(path.resolve("package.json"), "utf8"));
  assert.equal(pkg.dependencies["@google/generative-ai"], undefined);
  assert.ok(pkg.dependencies["@google/genai"]);
});

test("migrated Visa backend files contain no legacy SDK or deprecated 1.5 models", () => {
  for (const relPath of MIGRATED_FILES) {
    const src = fs.readFileSync(path.resolve(relPath), "utf8");
    assert.ok(!src.includes("@google/generative-ai"), `${relPath} still imports @google/generative-ai`);
    assert.ok(!src.includes("GoogleGenerativeAI"), `${relPath} still references GoogleGenerativeAI`);
    assert.ok(!src.includes("gemini-1.5-flash"), `${relPath} still references gemini-1.5-flash`);
    assert.ok(!src.includes("gemini-1.5-pro"), `${relPath} still references gemini-1.5-pro`);
    assert.ok(!src.includes("SchemaType"), `${relPath} still references legacy SchemaType`);
  }
});

test("shared geminiClient defaults to gemini-helium and strips markdown JSON fences", () => {
  assert.equal(DEFAULT_GEMINI_MODEL, "gemini-helium");
  assert.equal(extractJsonText("```json\n{\"ok\":true}\n```"), "{\"ok\":true}");
  assert.equal(extractJsonText("  {\"ok\":true}  "), "{\"ok\":true}");
});

test("Visa services work safely in rule-based fallback mode without GEMINI_API_KEY", async () => {
  const originalKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  try {
    const paymentSvc = new VisaPaymentService();
    const anomaly = await paymentSvc.detectAnomalies({
      sender: {
        accountId: "a1",
        name: "Acme Corp",
        countryCode: "US",
        businessType: "Software",
        accountType: "SETTLEMENT_ACCOUNT",
        accountNumber: "111122223333",
      },
      recipient: {
        name: "Global Co",
        countryCode: "GB",
        businessType: "Logistics",
        accountNumber: "444455556666",
        email: "ap@global.example",
      },
      paymentDetails: {
        amount: 150000,
        currency: "USD",
        urgency: "STANDARD",
        invoiceNumber: "INV-1001",
        invoiceDate: "2026-12-22",
        remittanceInfo: "Freight settlement",
      },
    });
    assert.equal(anomaly.recommendedAction, "FLAG_FOR_REVIEW");

    const routing = await paymentSvc.optimizeRouting({
      sender: {
        accountId: "a1",
        name: "Acme Corp",
        countryCode: "US",
        businessType: "Software",
        accountType: "SETTLEMENT_ACCOUNT",
        accountNumber: "111122223333",
      },
      recipient: {
        name: "Global Co",
        countryCode: "GB",
        businessType: "Logistics",
        accountNumber: "444455556666",
        email: "ap@global.example",
      },
      paymentDetails: {
        amount: 25000,
        currency: "USD",
        urgency: "STANDARD",
        invoiceNumber: "INV-1002",
        invoiceDate: "2026-12-22",
        remittanceInfo: "Quarterly invoice",
      },
    });
    assert.equal(routing.recommendedRoute, "B2B_CONNECT");

    const supplierSvc = new VisaSupplierService();
    const match = await supplierSvc.matchSupplier({ name: "Acme Industrial" });
    assert.equal(match.matched, true);

    const paySvc = new VisaPayService();
    assert.ok(paySvc.getTokenDetails("tok_55443322"));

    const bridge = new VisaGeminiBridge();
    const masked = bridge.maskPayload({
      transactionId: "tx-1",
      iso8583: {
        mti: "0100",
        pan: "4111111111114111",
        processingCode: "000000",
        amountTransaction: 5000,
        transmissionDateTime: "1222120000",
        stan: "123456",
        localTransactionTime: "120000",
        localTransactionDate: "1222",
        merchantType: "5411",
        posEntryMode: "051",
        currencyCode: "840",
      },
    });
    assert.equal(masked.iso8583.pan, "411111******4111");

    const poolSvc = new VisaProxyPoolService();
    const forecast = await poolSvc.forecastPoolUtilization("pool-visa-sua-usd-01");
    assert.ok(forecast.recommendedPoolSize >= 20);

    const dcvv2Bridge = new VisaDcvv2GeminiBridge("");
    const dcvv2 = await dcvv2Bridge.assessDcvv2Request({
      cardId: "card-1",
      transactionAmount: 42,
      merchantCategoryCode: "5411",
      deviceFingerprint: "dev-1",
      previousDcvv2Timestamp: Date.now() - 10_000,
    });
    assert.equal(dcvv2.action, "CHALLENGE");

    assert.ok(Array.isArray(visaBuyerStore.getBuyers()));
    assert.ok(visaBuyerStore.getBuyers().length >= 1);
  } finally {
    if (originalKey !== undefined) {
      process.env.GEMINI_API_KEY = originalKey;
    }
  }
});
