package com.kronos.markets.mcp;

import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Low-latency Java 21 Spring Boot MCP & Event Gateway for Markets Technology.
 * Supports JSON-RPC 2.0 tool invocation, dry-run validation, HITL approval state,
 * and Micrometer/OpenTelemetry latency instrumentation.
 */
@SpringBootApplication
public class McpGatewayApplication {
  public static void main(String[] args) {
    SpringApplication.run(McpGatewayApplication.class, args);
  }
}

@RestController
@RequestMapping("/api/v1/mcp")
class McpGatewayController {

  private final MeterRegistry meterRegistry;
  private final Map<String, Map<String, Object>> pendingApprovals = new ConcurrentHashMap<>();

  McpGatewayController(MeterRegistry meterRegistry) {
    this.meterRegistry = meterRegistry;
  }

  @GetMapping("/health")
  public Map<String, Object> health() {
    return Map.of(
        "status", "UP",
        "service", "kronos-mcp-java-gateway",
        "runtime", "java-21-virtual-threads",
        "timestamp", Instant.now().toString());
  }

  @GetMapping("/tools")
  public Map<String, Object> listTools() {
    return Map.of(
        "protocol", "mcp-jsonrpc-2.0",
        "tools", List.of(
            "firewall.policy.analyze",
            "markets.flow.discover",
            "trading.drift.detect",
            "risk.exposure.validate"));
  }

  @PostMapping("/invoke")
  public ResponseEntity<Map<String, Object>> invoke(@RequestBody Map<String, Object> request) {
    Timer.Sample sample = Timer.start(meterRegistry);
    try {
      String tool = String.valueOf(request.getOrDefault("tool", "markets.flow.discover"));
      boolean dryRun = Boolean.parseBoolean(String.valueOf(request.getOrDefault("dryRun", "true")));
      boolean requireApproval = Boolean.parseBoolean(String.valueOf(request.getOrDefault("requireApproval", "true")));
      String executionId = "exec_" + UUID.randomUUID().toString().substring(0, 12);
      String status = dryRun ? "DRY_RUN_VALIDATED" : (requireApproval ? "AWAITING_HITL_APPROVAL" : "EXECUTED");

      Map<String, Object> response = Map.of(
          "executionId", executionId,
          "tool", tool,
          "dryRun", dryRun,
          "status", status,
          "timestamp", Instant.now().toString());

      if ("AWAITING_HITL_APPROVAL".equals(status)) {
        pendingApprovals.put(executionId, response);
      }
      return ResponseEntity.ok(response);
    } finally {
      sample.stop(meterRegistry.timer("mcp.gateway.invoke.latency"));
    }
  }

  @PostMapping("/approvals/{executionId}/approve")
  public ResponseEntity<Map<String, Object>> approve(@PathVariable String executionId) {
    Map<String, Object> item = pendingApprovals.remove(executionId);
    if (item == null) {
      return ResponseEntity.notFound().build();
    }
    return ResponseEntity.ok(Map.of(
        "executionId", executionId,
        "status", "APPROVED_AND_DISPATCHED",
        "approvedAt", Instant.now().toString()));
  }
}
