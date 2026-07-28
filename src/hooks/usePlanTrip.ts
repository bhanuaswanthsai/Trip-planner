import { useCallback, useRef, useState } from "react";
import { Itinerary, ItinerarySchema, Day } from "../schemas/itinerary";
import { planTrip, planTripStream } from "../lib/apiClient";

export type TripStatus = "idle" | "loading" | "streaming" | "success" | "error";

export interface TripError {
  code: string;
  message: string;
}

export interface UsePlanTripReturn {
  status: TripStatus;
  itinerary: Itinerary | null;
  streamedDays: Day[];
  error: TripError | null;
  lastPrompt: string;
  planTrip: (prompt: string, currentItinerary?: Itinerary, refinement?: string) => void;
  retry: () => void;
  reset: () => void;
}

export function usePlanTrip(): UsePlanTripReturn {
  const [status, setStatus] = useState<TripStatus>("idle");
  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [streamedDays, setStreamedDays] = useState<Day[]>([]);
  const [error, setError] = useState<TripError | null>(null);
  const [lastPrompt, setLastPrompt] = useState("");

  // requestId staleness guard: holds the ID of the most recent request.
  // If a newer request is fired while an older one is in flight, the older
  // response is discarded when it resolves, preventing stale-data races.
  const latestRequestId = useRef<string>("");
  const abortControllerRef = useRef<AbortController | null>(null);

  const execute = useCallback(
    async (prompt: string, currentItinerary?: Itinerary, refinement?: string) => {
      // Cancel any in-flight request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const requestId = `${Date.now()}-${Math.random()}`;
      latestRequestId.current = requestId;

      const controller = new AbortController();
      abortControllerRef.current = controller;

      // 20-second timeout
      const timeoutId = setTimeout(() => {
        if (latestRequestId.current === requestId) {
          controller.abort();
          setStatus("error");
          setError({ code: "TIMEOUT", message: "This is taking too long. Try again?" });
        }
      }, 20000);

      setStatus("streaming");
      setStreamedDays([]);
      setError(null);

      try {
        // Try streaming first
        let streamSucceeded = false;
        let fullItinerary: Itinerary | null = null;

        await planTripStream(
          { prompt, currentItinerary, refinement },
          (day: Day) => {
            if (latestRequestId.current !== requestId) return;
            setStreamedDays((prev) => {
              const exists = prev.find((d) => d.day === day.day);
              if (exists) return prev.map((d) => (d.day === day.day ? day : d));
              return [...prev, day];
            });
          },
          (itinerary: Itinerary) => {
            if (latestRequestId.current !== requestId) return;
            fullItinerary = itinerary;
            streamSucceeded = true;
          },
          (_streamError: string) => {
            // Stream failed — fall through to non-streaming
            streamSucceeded = false;
          },
          controller.signal
        );

        if (controller.signal.aborted) return;

        if (streamSucceeded && fullItinerary) {
          clearTimeout(timeoutId);
          if (latestRequestId.current !== requestId) return;
          // Client-side Zod parse as defense-in-depth
          const parsed = ItinerarySchema.safeParse(fullItinerary);
          if (!parsed.success) {
            setStatus("error");
            setError({ code: "INVALID_SHAPE", message: "Received unexpected data format." });
            return;
          }
          setItinerary(parsed.data);
          setStatus("success");
          return;
        }

        // Fallback: non-streaming
        setStatus("loading");
        const response = await planTrip(
          { prompt, currentItinerary, refinement },
          controller.signal
        );

        clearTimeout(timeoutId);
        if (latestRequestId.current !== requestId) return; // stale — discard
        if (controller.signal.aborted) return;

        if (!response.success) {
          setStatus("error");
          const errResponse = response as { success: false; error: string; message?: string };
          setError({
            code: errResponse.error ?? "UNKNOWN",
            message: errResponse.message ?? "Something went wrong.",
          });
          return;
        }

        // Client-side Zod parse as defense-in-depth
        const parsed = ItinerarySchema.safeParse(response.data);
        if (!parsed.success) {
          setStatus("error");
          setError({ code: "INVALID_SHAPE", message: "Received unexpected data format." });
          return;
        }

        setItinerary(parsed.data);
        setStatus("success");
      } catch (err: unknown) {
        clearTimeout(timeoutId);
        if (controller.signal.aborted) {
          // Already handled by timeout or new request
          return;
        }
        if (latestRequestId.current !== requestId) return;
        setStatus("error");
        setError({
          code: "NETWORK",
          message: (err as Error)?.message ?? "Network error. Check your connection.",
        });
      }
    },
    []
  );

  const retry = useCallback(() => {
    if (lastPrompt) execute(lastPrompt);
  }, [lastPrompt, execute]);

  const reset = useCallback(() => {
    abortControllerRef.current?.abort();
    setStatus("idle");
    setItinerary(null);
    setStreamedDays([]);
    setError(null);
  }, []);

  const planTripFn = useCallback(
    (prompt: string, currentItinerary?: Itinerary, refinement?: string) => {
      setLastPrompt(prompt);
      execute(prompt, currentItinerary, refinement);
    },
    [execute]
  );

  return {
    status,
    itinerary,
    streamedDays,
    error,
    lastPrompt,
    planTrip: planTripFn,
    retry,
    reset,
  };
}
