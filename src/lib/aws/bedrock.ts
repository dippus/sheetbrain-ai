/**
 * Amazon Bedrock integration disabled.
 *
 * This compatibility shim deliberately performs no network requests, creates no
 * AWS clients, and reads no credentials. Existing agent callers receive null
 * and continue through their deterministic fallback implementations.
 */
export interface BedrockAgentInvokeOptions {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  timeoutMs?: number;
}

export async function invokeBedrockAgent<T>(
  _options: BedrockAgentInvokeOptions
): Promise<{ data: T | null; error: string; latencyMs: number }> {
  return {
    data: null,
    error: "BEDROCK_DISABLED",
    latencyMs: 0,
  };
}
