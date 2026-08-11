/**
 * ============================================================================
 * EPHEMERAL TOKEN ROUTE
 * ============================================================================
 * Mints short-lived client secrets for the Realtime API.
 *
 * Runs inside the Next.js app so the whole project works as a single local
 * process. Your real `OPENAI_API_KEY` stays on the server and is never sent to
 * the browser; the browser only ever receives the short-lived ephemeral token.
 *
 * WARNING: DO NOT USE IN PRODUCTION!
 * This endpoint is public and unmetered, so anyone who can reach it can spend
 * your OpenAI credits. It is dev-only.
 *
 * @link https://platform.openai.com/docs/guides/realtime-webrtc#creating-an-ephemeral-token
 */

import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "OPENAI_API_KEY is not set. Add it to sandbox/.env.local and restart the dev server.",
      },
      { status: 500 }
    );
  }

  const { searchParams } = new URL(request.url);
  const model = searchParams.get("model") ?? "gpt-realtime";
  const voice = searchParams.get("voice") ?? "marin";

  try {
    const response = await fetch(
      "https://api.openai.com/v1/realtime/client_secrets",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          session: {
            type: "realtime",
            model,
            audio: { output: { voice } },
          },
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      console.error("Token generation failed:", data);
    }
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Token generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate token" },
      { status: 500 }
    );
  }
}
