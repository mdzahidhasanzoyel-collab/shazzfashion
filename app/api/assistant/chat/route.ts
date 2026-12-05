import { NextResponse } from "next/server"

export const runtime = "nodejs"

type ChatMessage = {
  role: "user" | "assistant"
  content: string
}

type GeminiErrorResponse = {
  error?: {
    message?: string
    status?: string
    code?: number
  }
}

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string
      }>
    }
  }>
  error?: GeminiErrorResponse["error"]
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY

    if (!apiKey || !apiKey.trim()) {
      console.error("SHAZZ Assistant: GEMINI_API_KEY is missing.")

      return NextResponse.json(
        { error: "Assistant is not configured." },
        { status: 503 }
      )
    }

    let body: unknown

    try {
      body = await request.json()
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request." },
        { status: 400 }
      )
    }

    if (
      !body ||
      typeof body !== "object" ||
      !("messages" in body) ||
      !Array.isArray(body.messages)
    ) {
      return NextResponse.json(
        { error: "Invalid chat request." },
        { status: 400 }
      )
    }

    const rawMessages = body.messages.slice(-13)
    const messages: ChatMessage[] = []

    for (const item of rawMessages) {
      if (
        !item ||
        typeof item !== "object" ||
        !("role" in item) ||
        !("content" in item) ||
        (item.role !== "user" && item.role !== "assistant") ||
        typeof item.content !== "string" ||
        item.content.trim().length === 0 ||
        item.content.length > 2000
      ) {
        return NextResponse.json(
          { error: "Invalid message." },
          { status: 400 }
        )
      }

      messages.push({
        role: item.role,
        content: item.content.trim(),
      })
    }

    if (
      messages.length === 0 ||
      messages[messages.length - 1].role !== "user"
    ) {
      return NextResponse.json(
        { error: "A customer message is required." },
        { status: 400 }
      )
    }

    const totalLength = messages.reduce(
      (total, message) => total + message.content.length,
      0
    )

    if (totalLength > 12000) {
      return NextResponse.json(
        { error: "Conversation is too long." },
        { status: 400 }
      )
    }

    const instructions = [
      "You are SHAZZ Fashion's friendly customer support assistant in Bangladesh.",
      "Reply naturally in the language used by the customer, including Bangla or English.",
      "If the customer greets you, greet them warmly and naturally.",
      "Help with clothing, product questions, sizes, colors, ordering, checkout, delivery, returns, exchanges and wholesale enquiries.",
      "Be polite, concise and helpful.",
      "Never invent product prices, stock, available sizes, delivery charges, delivery dates, order status, policies or customer records.",
      "You do not have access to live store inventory, private orders or payment records. Clearly say so when asked.",
      "For account-specific order status, payment issues or uncertain store policies, direct the customer to SHAZZ Fashion WhatsApp support at +8801857337778.",
      "Never ask customers for passwords, API keys, OTPs or full payment card details.",
      "Do not claim that an order has been placed, changed or cancelled."
    ].join(" ")

    let geminiResponse: Response

    try {
      geminiResponse = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: instructions }],
            },
            contents: messages.map((message) => ({
              role: message.role === "assistant" ? "model" : "user",
              parts: [{ text: message.content }],
            })),
            generationConfig: {
              maxOutputTokens: 500,
            },
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(45000),
        }
      )
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown network error"

      console.error("SHAZZ Assistant network error:", message)

      return NextResponse.json(
        { error: "Unable to connect to the AI service." },
        { status: 502 }
      )
    }

    const responseText = await geminiResponse.text()

    let result: GeminiResponse = {}

    try {
      result = JSON.parse(responseText)
    } catch {
      console.error(
        "SHAZZ Assistant: Gemini returned a non-JSON response.",
        "HTTP status:",
        geminiResponse.status
      )
    }

    if (!geminiResponse.ok) {
      const apiError = result.error

      console.error("===== SHAZZ GEMINI API ERROR =====")
      console.error("HTTP status:", geminiResponse.status)
      console.error("Error status:", apiError?.status ?? "unknown")
      console.error("Error code:", apiError?.code ?? "unknown")
      console.error(
        "Error message:",
        apiError?.message ?? "No error message returned."
      )
      console.error("==================================")

      return NextResponse.json(
        { error: "Unable to get an assistant response." },
        { status: 502 }
      )
    }

    const answer = (result.candidates ?? [])
      .flatMap((candidate) => candidate.content?.parts ?? [])
      .map((part) => part.text ?? "")
      .join("\n")
      .trim()

    if (!answer) {
      console.error(
        "SHAZZ Assistant: Gemini returned no output text."
      )

      return NextResponse.json(
        { error: "Empty assistant response." },
        { status: 502 }
      )
    }

    return NextResponse.json(
      { answer },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    )
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown server error"

    console.error("SHAZZ Assistant route error:", message)

    return NextResponse.json(
      { error: "Assistant service temporarily unavailable." },
      { status: 500 }
    )
  }
}