import { describe, it, expect } from "vitest";
import {
  mapRawError,
  WalletNotInstalledError,
  AccountNotFundedError,
  UserRejectedTransactionError,
  NetworkError,
  InsufficientBalanceError,
  ContractExecutionError,
} from "./errors";

describe("Error Mapping", () => {
  it("should map 404 status error to AccountNotFundedError", () => {
    const err = new Error("Horizon error");
    err.status = 404;
    const mapped = mapRawError(err);
    expect(mapped).toBeInstanceOf(AccountNotFundedError);
    expect(mapped.message).toContain("not funded on the Testnet");
  });

  it("should map response status 404 error to AccountNotFundedError", () => {
    const err = new Error("Horizon response error");
    err.response = { status: 404 };
    const mapped = mapRawError(err);
    expect(mapped).toBeInstanceOf(AccountNotFundedError);
  });

  it("should map errors mentioning 'funded' to AccountNotFundedError", () => {
    const err = new Error("Failed to load account sequence from Testnet. Ensure your account is funded.");
    const mapped = mapRawError(err);
    expect(mapped).toBeInstanceOf(AccountNotFundedError);
  });

  it("should map errors mentioning 'not found' (without extension) to AccountNotFundedError", () => {
    const err = new Error("Account not found on the network");
    const mapped = mapRawError(err);
    expect(mapped).toBeInstanceOf(AccountNotFundedError);
  });

  it("should map errors mentioning 'wallet not found' or 'not installed' to WalletNotInstalledError", () => {
    const err = new Error("Freighter extension not found");
    const mapped = mapRawError(err, "Freighter");
    expect(mapped).toBeInstanceOf(WalletNotInstalledError);
  });

  it("should map signature rejection error to UserRejectedTransactionError", () => {
    const err = new Error("declined by user");
    const mapped = mapRawError(err);
    expect(mapped).toBeInstanceOf(UserRejectedTransactionError);
  });

  it("should map actual network timeout to NetworkError", () => {
    const err = new Error("connection timeout");
    const mapped = mapRawError(err);
    expect(mapped).toBeInstanceOf(NetworkError);
  });

  it("should map actual insufficient balance / underfunded to InsufficientBalanceError", () => {
    const err = new Error("op_underfunded");
    const mapped = mapRawError(err);
    expect(mapped).toBeInstanceOf(InsufficientBalanceError);
  });

  it("should map contract simulation failed to ContractExecutionError", () => {
    const err = new Error("contract simulation failed");
    const mapped = mapRawError(err);
    expect(mapped).toBeInstanceOf(ContractExecutionError);
  });
});
