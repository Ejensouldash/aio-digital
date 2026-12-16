import "server-only"
import { GoogleGenerativeAI, type Part } from "@google/generative-ai"

export const GEMINI_MODEL = "gemini-3.8-flash"

function getCandidateModels(): string[] {
  const envChat = process.env.GEMINI_CHAT_MODEL?.trim()
  const raw = [
    GEMINI_MODEL,
    envChat,
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite",
    "gemini-flash-lite-latest",
  ].filter((m): m is string => Boolean(m && m.length > 0))
  return Array.from(new Set(raw))
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error ?? "Unknown Gemini error")
}

function shouldFallback(message: string): boolean {
  const value = message.toLowerCase()
  return [
    "429",
    "500",
    "502",
    "503",
    "504",
    "404",
    "high demand",
    "overload",
    "timeout",
    "timed out",
    "unavailable",
    "fetch failed",
  ].some((token) => value.includes(token))
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout after ${ms}ms waiting for ${label}`))
    }, ms)
    promise.then(
      (val) => {
        clearTimeout(timer)
        resolve(val)
      },
      (err) => {
        clearTimeout(timer)
        reject(err)
      }
    )
  })
}

/**
 * Generates text using gemini-3.8-flash first with a fast timeout and instant
 * fallback to gemini-3.6-flash / gemini-3.5-flash-lite when 3.8-flash is overloaded.
 */
export async function generateGeminiText(
  input: string | Array<string | Part>,
  timeoutMs = 4000
): Promise<{ text: string; modelUsed: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in server environment.")
  }

  const genAI = new GoogleGenerativeAI(apiKey)
  const candidates = getCandidateModels()
  let lastError: unknown

  for (let i = 0; i < candidates.length; i++) {
    const modelName = candidates[i]
    const isLast = i === candidates.length - 1
    // Give the primary model a tight timeout so overloaded responses fail fast to fallback
    const perModelTimeout = i === 0 ? timeoutMs : Math.max(timeoutMs, 10000)

    try {
      const model = genAI.getGenerativeModel({ model: modelName })
      const result = await withTimeout(
        model.generateContent(input),
        perModelTimeout,
        modelName
      )
      const text = result.response.text()
      if (!text?.trim()) {
        throw new Error(`Empty response from ${modelName}`)
      }
      return { text, modelUsed: modelName }
    } catch (err) {
      lastError = err
      const msg = messageOf(err)
      if (isLast || !shouldFallback(msg)) {
        break
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error(messageOf(lastError))
}

export function parseAiJsonResponse<T>(rawResponse: string): T {
  const cleaned = rawResponse.trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim()
  const objectStart = cleaned.indexOf("{")
  const arrayStart = cleaned.indexOf("[")
  const starts = [objectStart, arrayStart].filter((i) => i >= 0)
  const start = starts.length ? Math.min(...starts) : -1
  const end = start === arrayStart ? cleaned.lastIndexOf("]") : cleaned.lastIndexOf("}")
  if (start < 0 || end <= start) {
    throw new Error("AI response did not contain valid JSON")
  }
  return JSON.parse(cleaned.slice(start, end + 1)) as T
}
