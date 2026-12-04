
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import {
  CheckCircle2,
  Copy,
  RefreshCw,
  ShieldCheck,
  Wallet,
  ArrowLeft,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";

import {
  confirmDeposit,
  generateDepositAccount,
  type DepositResponse,
} from "../features/depositService";

const PRESET_AMOUNTS = [
  2000, 3000, 5000, 10000,
  20000, 50000, 100000, 200000,
];

function getErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const data = error.response?.data;

    if (
      data &&
      typeof data === "object" &&
      "message" in data &&
      typeof data.message === "string"
    ) {
      return data.message;
    }
  }

  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function getReference(response: DepositResponse | null): string {
  return response?.reference || response?.deposit?.reference || "";
}

function getPaymentUrl(response: DepositResponse | null): string {
  return (
    response?.authorizationUrl ||
    response?.deposit?.authorizationUrl ||
    ""
  );
}

export default function DepositPanel() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [amount, setAmount] = useState("");
  const [deposit, setDeposit] = useState<DepositResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  const [paymentComplete, setPaymentComplete] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutBlocked, setCheckoutBlocked] = useState(false);

  const handledCallbackReference = useRef("");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const paymentUrl = getPaymentUrl(deposit);
  const reference = getReference(deposit);

  const isComplete =
    paymentComplete ||
    deposit?.deposit?.status === "COMPLETED";

  // Verify payment with your backend.
  const handleVerify = useCallback(async (paymentReference: string) => {
    if (!paymentReference) {
      setError("Payment reference is missing. Please start a new deposit.");
      return;
    }

    setVerifying(true);
    setError("");
    setStatusMessage("");

    try {
      const result = await confirmDeposit({
        reference: paymentReference,
      });

      setDeposit((current) => ({
        ...(current || {}),
        ...result,
        reference: result.reference || paymentReference,
      }));

      const completed =
        result.success === true ||
        result.deposit?.status === "COMPLETED";

      setPaymentComplete(completed);

      setStatusMessage(
        completed
          ? "Payment confirmed. Your wallet has been credited successfully."
          : result.message ||
              "Payment verification is still processing. Please check again shortly."
      );

      if (completed) {
        setShowCheckout(false);
      }
    } catch (verifyError) {
      console.error("Deposit verification failed:", verifyError);
      setError(getErrorMessage(verifyError));
    } finally {
      setVerifying(false);
    }
  }, []);

  // Handle Paystack redirect callback.
  useEffect(() => {
    const callbackReference =
      searchParams.get("reference") ||
      searchParams.get("trxref");

    if (
      !callbackReference ||
      handledCallbackReference.current === callbackReference
    ) {
      return;
    }

    handledCallbackReference.current = callbackReference;

    setDeposit((current) => ({
      ...(current || {}),
      reference: callbackReference,
    }));

    setShowCheckout(false);

    void handleVerify(callbackReference);

    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);

        next.delete("reference");
        next.delete("trxref");

        return next;
      },
      { replace: true }
    );
  }, [handleVerify, searchParams, setSearchParams]);

  // Initialize deposit.
  const handleInitialize = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const parsedAmount = Number(amount);

    if (
      !Number.isSafeInteger(parsedAmount) ||
      parsedAmount < 500
    ) {
      setError("Enter a valid whole amount of at least ₦500.");
      return;
    }

    setLoading(true);
    setError("");
    setStatusMessage("");

    try {
      const response = await generateDepositAccount({
        amount: parsedAmount,
      });

      const url = getPaymentUrl(response);
      const paymentReference = getReference(response);

      if (!url || !paymentReference) {
        throw new Error(
          "Unable to initialize payment. Please try again."
        );
      }

      setDeposit(response);
      setPaymentComplete(false);
      setCheckoutBlocked(false);
      setShowCheckout(true);
    } catch (initializeError) {
      console.error("Deposit initialization failed:", initializeError);
      setError(getErrorMessage(initializeError));
    } finally {
      setLoading(false);
    }
  };

  // Reset deposit.
  const resetDeposit = () => {
    setDeposit(null);
    setAmount("");
    setError("");
    setStatusMessage("");
    setPaymentComplete(false);
    setShowCheckout(false);
    setCheckoutBlocked(false);
  };

  // Copy payment reference.
  const copyReference = async () => {
    if (!reference) return;

    try {
      await navigator.clipboard.writeText(reference);
      setStatusMessage("Payment reference copied successfully.");
    } catch (copyError) {
      console.error("Copy failed:", copyError);
      setError("Unable to copy reference. Please copy it manually.");
    }
  };

  // Open Paystack in the current tab if iframe embedding is unavailable.
  const openSameTabCheckout = () => {
    if (!paymentUrl) return;

    window.location.assign(paymentUrl);
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10">

      <section className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl shadow-black/30">

        {/* Header */}
        <header className="border-b border-slate-800 bg-gradient-to-br from-blue-950 via-slate-900 to-slate-900 px-6 py-8 sm:px-8">

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10 text-blue-400">
            <Wallet size={30} />
          </div>

          <h1 className="mt-5 text-center text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Add Funds to Your Wallet
          </h1>

          <p className="mt-2 text-center text-sm text-slate-400">
            Fund your wallet securely using Paystack.
          </p>

          <div className="mt-5 flex items-center justify-center gap-2 text-xs font-medium text-emerald-400">
            <ShieldCheck size={16} />
            Secure payment processing
          </div>

        </header>

        <div className="space-y-6 p-6 sm:p-8">

          {/* Error message */}
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              {error}
            </div>
          )}

          {/* Status message */}
          {statusMessage && (
            <div
              role="status"
              className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
                isComplete
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-blue-500/30 bg-blue-500/10 text-blue-200"
              }`}
            >
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />

              <span>{statusMessage}</span>
            </div>
          )}

          {/* STEP 1: Select deposit amount */}
          {!deposit ? (

            <form
              onSubmit={handleInitialize}
              className="space-y-6"
            >

              <div>
                <h2 className="text-sm font-semibold text-white">
                  Choose deposit amount
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Select an amount or enter your preferred amount.
                </p>
              </div>

              {/* Preset amounts */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

                {PRESET_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setAmount(String(preset));
                      setError("");
                    }}
                    className={`rounded-xl border px-3 py-4 text-sm font-semibold transition-all ${
                      Number(amount) === preset
                        ? "border-blue-400 bg-blue-600 text-white shadow-lg shadow-blue-900/30"
                        : "border-slate-700 bg-slate-950 text-slate-300 hover:border-blue-500 hover:bg-slate-800"
                    }`}
                  >
                    ₦{preset.toLocaleString("en-NG")}
                  </button>
                ))}

              </div>

              {/* Custom amount */}
              <div>
                <label
                  htmlFor="deposit-amount"
                  className="text-sm font-semibold text-slate-200"
                >
                  Custom amount
                </label>

                <div className="mt-2 flex items-center rounded-xl border border-slate-700 bg-slate-950 px-4 transition focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/10">

                  <span className="mr-3 text-lg font-semibold text-slate-500">
                    ₦
                  </span>

                  <input
                    id="deposit-amount"
                    type="number"
                    min={500}
                    step={1}
                    inputMode="numeric"
                    value={amount}
                    onChange={(event) => {
                      setAmount(event.target.value);
                      setError("");
                    }}
                    placeholder="Enter amount"
                    className="w-full bg-transparent py-4 text-white outline-none placeholder:text-slate-600"
                    required
                  />

                </div>

                <p className="mt-2 text-xs text-slate-500">
                  Minimum deposit: ₦500
                </p>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading || verifying}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-4 font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && (
                  <RefreshCw size={18} className="animate-spin" />
                )}

                {loading
                  ? "Initializing secure payment..."
                  : "Continue to secure payment"}
              </button>

              <p className="text-center text-xs leading-5 text-slate-500">
                Your wallet will only be credited after successful
                payment verification.
              </p>

            </form>

          ) : isComplete ? (

            /* STEP 3: Payment successful */
            <div className="space-y-6 py-4 text-center">

              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-emerald-500/20 bg-emerald-500/10">
                <CheckCircle2 size={42} className="text-emerald-400" />
              </div>

              <div>
                <h2 className="text-2xl font-bold text-white">
                  Deposit Successful!
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Your payment has been verified and your wallet
                  has been credited successfully.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-700 bg-slate-950 p-5">

                <p className="text-sm text-slate-400">
                  Amount deposited
                </p>

                <p className="mt-2 text-3xl font-bold text-emerald-400">
                  ₦{(
                    deposit.deposit?.expectedAmount ??
                    Number(amount)
                  ).toLocaleString("en-NG")}
                </p>

                {typeof deposit.creditedCoins === "number" && (
                  <div className="mt-4 border-t border-slate-800 pt-4">
                    <p className="text-xs text-slate-500">
                      Coins credited
                    </p>

                    <p className="mt-1 text-xl font-bold text-white">
                      {deposit.creditedCoins.toLocaleString()}
                    </p>
                  </div>
                )}

              </div>

              <button
                type="button"
                onClick={resetDeposit}
                className="w-full rounded-xl bg-blue-600 px-4 py-4 font-semibold text-white transition hover:bg-blue-500"
              >
                Make Another Deposit
              </button>

            </div>

          ) : (

            /* STEP 2: Payment checkout */
            <div className="space-y-5">

              {/* Transaction information */}
              <div className="rounded-2xl border border-slate-700 bg-slate-950 p-5">

                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-400">
                    Deposit amount
                  </p>

                  <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300">
                    Awaiting payment
                  </span>
                </div>

                <p className="mt-2 text-3xl font-bold text-white">
                  ₦{(
                    deposit.deposit?.expectedAmount ??
                    Number(amount)
                  ).toLocaleString("en-NG")}
                </p>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-800 pt-4">

                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">
                      Transaction reference
                    </p>

                    <p className="mt-1 truncate font-mono text-xs text-slate-300">
                      {reference}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void copyReference()}
                    aria-label="Copy payment reference"
                    className="shrink-0 rounded-lg border border-slate-700 p-2.5 text-slate-300 transition hover:border-blue-500 hover:text-white"
                  >
                    <Copy size={17} />
                  </button>

                </div>
              </div>

              {/* Embedded Paystack checkout */}
              {paymentUrl && showCheckout && !checkoutBlocked && (

                <div className="overflow-hidden rounded-2xl border border-slate-700 bg-white shadow-xl">

                  <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-4">

                    <div>
                      <h3 className="font-semibold text-slate-900">
                        Secure Checkout
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        Complete your payment with Paystack
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                      <ShieldCheck size={14} />
                      Protected
                    </div>

                  </div>

                  <iframe
                    ref={iframeRef}
                    src={paymentUrl}
                    title="Paystack secure payment checkout"
                    className="h-[650px] w-full border-0 bg-white"
                    allow="payment"
                    referrerPolicy="strict-origin-when-cross-origin"
                  />

                  <div className="border-t border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-center text-xs text-slate-500">
                      Secure payment processing by Paystack.
                    </p>
                  </div>

                </div>
              )}

              {/* Same-tab fallback */}
              {paymentUrl && checkoutBlocked && (
                <div className="space-y-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5">

                  <p className="text-sm leading-6 text-slate-300">
                    Paystack checkout cannot be displayed inside this
                    page. Continue securely using the same browser tab.
                  </p>

                  <button
                    type="button"
                    onClick={openSameTabCheckout}
                    className="w-full rounded-xl bg-blue-600 px-4 py-4 font-semibold text-white transition hover:bg-blue-500"
                  >
                    Continue to Paystack
                  </button>

                </div>
              )}

              {/* Verify payment */}
              <button
                type="button"
                onClick={() => void handleVerify(reference)}
                disabled={verifying}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-4 font-semibold text-emerald-300 transition hover:bg-emerald-500/10 disabled:opacity-60"
              >
                {verifying ? (
                  <RefreshCw size={18} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={18} />
                )}

                {verifying
                  ? "Verifying payment..."
                  : "I have paid — Verify payment"}
              </button>

              <p className="text-center text-xs leading-6 text-slate-500">
                Complete your payment using the details provided by
                Paystack. Your wallet will be credited only after
                the transaction has been verified by our server.
              </p>

              <button
                type="button"
                onClick={resetDeposit}
                className="flex w-full items-center justify-center gap-2 py-2 text-sm text-slate-500 transition hover:text-white"
              >
                <ArrowLeft size={15} />
                Cancel and start over
              </button>

            </div>
          )}

        </div>

        {/* Footer */}
        <footer className="border-t border-slate-800 px-6 py-4">
          <p className="text-center text-xs text-slate-600">
            Secure transactions • Powered by Paystack
          </p>
        </footer>

      </section>
    </main>
  );
}
