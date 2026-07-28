import { Horizon, rpc } from "@stellar/stellar-sdk";

export const HORIZON_ENDPOINTS = [
  "https://horizon-testnet.stellar.org",
  "https://horizon-testnet.publicnode.com"
];

export const RPC_ENDPOINTS = [
  "https://soroban-testnet.stellar.org",
  "https://soroban-testnet.publicnode.com"
];

// Cache the working endpoints, defaulting to the primary SDF ones
let activeHorizonUrl = HORIZON_ENDPOINTS[0];
let activeRpcUrl = RPC_ENDPOINTS[0];

/**
 * Probes the endpoints to find the first responsive one.
 * Falls back to secondary endpoints if the primary one fails.
 */
export const probeEndpoints = async () => {
  // Probe Horizon endpoints
  for (const url of HORIZON_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      const res = await fetch(url, { method: "GET", mode: "cors", signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        activeHorizonUrl = url;
        break;
      }
    } catch (e) {
      console.warn(`Horizon probe failed for ${url}:`, e);
    }
  }

  // Probe RPC endpoints
  for (const url of RPC_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      // Soroban RPC returns 405 Method Not Allowed on GET, which indicates the server is active
      const res = await fetch(url, { method: "GET", mode: "cors", signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.status === 200 || res.status === 405) {
        activeRpcUrl = url;
        break;
      }
    } catch (e) {
      console.warn(`RPC probe failed for ${url}:`, e);
    }
  }

  console.log(`Active Horizon URL: ${activeHorizonUrl}`);
  console.log(`Active RPC URL: ${activeRpcUrl}`);
};

export const getHorizonServer = () => new Horizon.Server(activeHorizonUrl);
export const getRpcServer = () => new rpc.Server(activeRpcUrl);
export const getRpcUrl = () => activeRpcUrl;
export const getHorizonUrl = () => activeHorizonUrl;
export const getActiveRpcUrl = () => activeRpcUrl;
