import { ConnectionError, TimeoutError } from "../errors/index.js";
import { errorFor } from "./response.js";
import { retryDelay } from "./retry.js";

export type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

export interface TransportOptions {
  apiKey: string;
  fetch: FetchLike;
  timeout: number;
  maxRetries: number;
  userAgent: string;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Sends each request with the key, the User-Agent and the timeout, and retries it. */
export class Transport {
  readonly #options: TransportOptions;

  constructor(options: TransportOptions) {
    this.#options = options;
  }

  get<T>(url: string, auth: boolean, read: (response: Response) => Promise<T>): Promise<T> {
    return this.#retrying(url, auth, read);
  }

  /** A POST with a JSON body, retried like a GET: only for routes that read. */
  post<T>(url: string, body: unknown, read: (response: Response) => Promise<T>): Promise<T> {
    return this.#retrying(url, true, read, JSON.stringify(body));
  }

  async #retrying<T>(url: string, auth: boolean, read: (response: Response) => Promise<T>, body?: string): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      try {
        return await this.#send(url, auth, read, body);
      } catch (error) {
        const delay = retryDelay(error, attempt, this.#options.maxRetries);

        if (delay === null) {
          throw error;
        }

        await sleep(delay);
      }
    }
  }

  async #send<T>(url: string, auth: boolean, read: (response: Response) => Promise<T>, payload?: string): Promise<T> {
    const { apiKey, fetch, timeout, userAgent } = this.#options;
    const headers: Record<string, string> = { "User-Agent": userAgent };

    if (payload !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    if (auth) {
      headers.Authorization = `Bearer ${apiKey}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    let response: Response;
    let body: unknown;
    const init: RequestInit =
      payload === undefined ? { method: "GET", headers } : { method: "POST", headers, body: payload };

    try {
      response = await fetch(url, { ...init, signal: controller.signal });

      if (response.ok) {
        return await read(response);
      }

      body = await response.json().catch(() => null);
    } catch (cause) {
      if (controller.signal.aborted) {
        throw new TimeoutError(`The request timed out after ${timeout} ms`, { cause });
      }

      throw new ConnectionError("The request could not reach the Oushodh API", { cause });
    } finally {
      clearTimeout(timer);
    }

    const retryAfter = Number.parseInt(response.headers.get("retry-after") ?? "", 10);

    throw errorFor(response.status, body, Number.isNaN(retryAfter) ? null : retryAfter);
  }
}
