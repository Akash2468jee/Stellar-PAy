import { describe, it, expect, vi, beforeEach } from "vitest";
import { checkWalletInstalled, connectWallet, signTx, WALLET_TYPES } from "./wallet-manager";
import { isConnected, requestAccess, signTransaction } from "@stellar/freighter-api";
import albedo from "@albedo-link/intent";

vi.mock("@stellar/freighter-api", () => ({
  isConnected: vi.fn(),
  requestAccess: vi.fn(),
  signTransaction: vi.fn(),
}));

vi.mock("@albedo-link/intent", () => ({
  default: {
    publicKey: vi.fn(),
    tx: vi.fn(),
  },
}));

describe("Wallet Manager", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("checkWalletInstalled", () => {
    it("should return true if Freighter is installed", async () => {
      isConnected.mockResolvedValue({ isConnected: true });
      const result = await checkWalletInstalled(WALLET_TYPES.FREIGHTER);
      expect(result).toBe(true);
      expect(isConnected).toHaveBeenCalledTimes(1);
    });

    it("should return false if Freighter is not installed", async () => {
      isConnected.mockResolvedValue({ isConnected: false });
      const result = await checkWalletInstalled(WALLET_TYPES.FREIGHTER);
      expect(result).toBe(false);
    });

    it("should return false if Freighter check throws an error", async () => {
      isConnected.mockRejectedValue(new Error("Connection failed"));
      const result = await checkWalletInstalled(WALLET_TYPES.FREIGHTER);
      expect(result).toBe(false);
    });

    it("should return true for Albedo (since it is web-based)", async () => {
      const result = await checkWalletInstalled(WALLET_TYPES.ALBEDO);
      expect(result).toBe(true);
    });

    it("should return false for unsupported wallet types", async () => {
      const result = await checkWalletInstalled("invalid_wallet");
      expect(result).toBe(false);
    });
  });

  describe("connectWallet", () => {
    it("should successfully connect to Freighter and return address", async () => {
      isConnected.mockResolvedValue({ isConnected: true });
      requestAccess.mockResolvedValue({ address: "GB123..." });

      const result = await connectWallet(WALLET_TYPES.FREIGHTER);
      expect(result).toBe("GB123...");
      expect(requestAccess).toHaveBeenCalledTimes(1);
    });

    it("should throw error if Freighter is not installed", async () => {
      isConnected.mockResolvedValue({ isConnected: false });
      await expect(connectWallet(WALLET_TYPES.FREIGHTER)).rejects.toThrow("Freighter wallet is not installed.");
    });

    it("should throw error if Freighter returns error object", async () => {
      isConnected.mockResolvedValue({ isConnected: true });
      requestAccess.mockResolvedValue({ error: "Access denied by user" });

      await expect(connectWallet(WALLET_TYPES.FREIGHTER)).rejects.toThrow("Access denied by user");
    });

    it("should throw error if Freighter returns no address", async () => {
      isConnected.mockResolvedValue({ isConnected: true });
      requestAccess.mockResolvedValue({ address: "" });

      await expect(connectWallet(WALLET_TYPES.FREIGHTER)).rejects.toThrow(
        "User denied access or no account is available in Freighter."
      );
    });

    it("should successfully connect to Albedo and return public key", async () => {
      albedo.publicKey.mockResolvedValue({ pubkey: "GB456..." });

      const result = await connectWallet(WALLET_TYPES.ALBEDO);
      expect(result).toBe("GB456...");
      expect(albedo.publicKey).toHaveBeenCalledTimes(1);
    });

    it("should throw error if Albedo returns no public key", async () => {
      albedo.publicKey.mockResolvedValue({});
      await expect(connectWallet(WALLET_TYPES.ALBEDO)).rejects.toThrow("Failed to retrieve public key from Albedo.");
    });
  });

  describe("signTx", () => {
    const mockXdr = "AAAAAgAAAA...";
    const mockNetwork = "Test SDF Network ; September 2015";

    it("should successfully sign transaction with Freighter", async () => {
      signTransaction.mockResolvedValue({ signedTxXdr: "SIGNED_XDR" });

      const result = await signTx(WALLET_TYPES.FREIGHTER, mockXdr, mockNetwork);
      expect(result).toBe("SIGNED_XDR");
      expect(signTransaction).toHaveBeenCalledWith(mockXdr, { networkPassphrase: mockNetwork });
    });

    it("should throw error if Freighter signing fails", async () => {
      signTransaction.mockResolvedValue({ error: "User rejected transaction" });

      await expect(signTx(WALLET_TYPES.FREIGHTER, mockXdr, mockNetwork)).rejects.toThrow("User rejected transaction");
    });

    it("should successfully sign transaction with Albedo on testnet", async () => {
      albedo.tx.mockResolvedValue({ signed_envelope_xdr: "SIGNED_ALBEDO_XDR" });

      const result = await signTx(WALLET_TYPES.ALBEDO, mockXdr, mockNetwork);
      expect(result).toBe("SIGNED_ALBEDO_XDR");
      expect(albedo.tx).toHaveBeenCalledWith({ xdr: mockXdr, network: "testnet" });
    });

    it("should successfully sign transaction with Albedo on public network", async () => {
      albedo.tx.mockResolvedValue({ signed_envelope_xdr: "SIGNED_ALBEDO_PUBLIC_XDR" });

      const result = await signTx(WALLET_TYPES.ALBEDO, mockXdr, "Public Global Stellar Network ; October 2015");
      expect(result).toBe("SIGNED_ALBEDO_PUBLIC_XDR");
      expect(albedo.tx).toHaveBeenCalledWith({ xdr: mockXdr, network: "public" });
    });

    it("should throw error if Albedo signing fails", async () => {
      albedo.tx.mockResolvedValue({});

      await expect(signTx(WALLET_TYPES.ALBEDO, mockXdr, mockNetwork)).rejects.toThrow(
        "Albedo did not return a signed transaction envelope."
      );
    });

    it("should throw error for unsupported wallet type", async () => {
      await expect(signTx("invalid_wallet", mockXdr, mockNetwork)).rejects.toThrow(
        "Unsupported wallet type for signing."
      );
    });
  });
});
