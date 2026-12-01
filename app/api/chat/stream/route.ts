import OpenAI from 'openai';

const defaultInstructions = 'You are a helpful AI assistant specialized in document analysis and code review.';
const quotaErrorMessage = 'The OpenAI API project has no available credits. Check billing for its organization.';
const streamErrorMessage = 'The OpenAI response stream ended before completion.';

function isQuotaError(code?: string | null, type?: string | null) {
  return code === 'credit_balance_exhausted' || code === 'insufficient_quota' || type === 'insufficient_quota';
}

function isChatMessage(value: unknown): value is { role: 'user' | 'assistant'; content: string } {
  return typeof value === 'object' && value !== null &&
    'role' in value && (value.role === 'user' || value.role === 'assistant') &&
    'content' in value && typeof value.content === 'string';
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return Response.json({ details: 'Set OPENAI_API_KEY in the server environment and restart the app.' }, { status: 500 });
  }

  const payload: unknown = await request.json().catch(() => null);
  if (typeof payload !== 'object' || payload === null) {
    return Response.json({ details: 'Invalid request body.' }, { status: 400 });
  }

  const { messages, systemPrompt } = payload as { messages?: unknown; systemPrompt?: unknown };
  if (!Array.isArray(messages) || messages.length === 0 || !messages.every(isChatMessage)) {
    return Response.json({ details: 'Invalid messages format.' }, { status: 400 });
  }

  try {
    const openai = new OpenAI({ apiKey });
    const response = await openai.responses.create({
      model: process.env.OPENAI_MODEL?.trim() || 'gpt-6-luna',
      instructions: typeof systemPrompt === 'string' && systemPrompt.trim() ? systemPrompt : defaultInstructions,
      input: messages.map(({ role, content }) => ({ role, content })),
      max_output_tokens: 8192,
      store: false,
      stream: true,
    }, { signal: request.signal });

    const encoder = new TextEncoder();
    let canceled = false;
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let failure: string | null = streamErrorMessage;
        try {
          for await (const event of response) {
            if (event.type === 'response.output_text.delta' || event.type === 'response.refusal.delta') {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: event.delta })}\n\n`));
            }

            if (event.type === 'response.completed' || (event.type === 'response.incomplete' &&
              event.response.incomplete_details?.reason === 'max_output_tokens')) {
              failure = null;
              break;
            }

            if (event.type === 'response.failed' || event.type === 'error') {
              const code = event.type === 'error' ? event.code : event.response.error?.code;
              if (isQuotaError(code)) failure = quotaErrorMessage;
              break;
            }

            if (event.type === 'response.incomplete') break;
          }
        } catch (error) {
          if (error instanceof OpenAI.APIError && isQuotaError(error.code, error.type)) {
            failure = quotaErrorMessage;
          }
        }

        if (canceled) return;
        const terminal = failure === null ? '[DONE]' : JSON.stringify({ error: failure });
        controller.enqueue(encoder.encode(`data: ${terminal}\n\n`));
        controller.close();
      },
      cancel() {
        canceled = true;
        response.controller.abort();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
      },
    });
  } catch (error) {
    const apiError = error instanceof OpenAI.APIError ? error : undefined;
    console.error('OpenAI chat request failed', { status: apiError?.status, requestId: apiError?.requestID });

    if (isQuotaError(apiError?.code, apiError?.type)) {
      return Response.json({ details: quotaErrorMessage }, { status: 429 });
    }

    switch (apiError?.status) {
      case 401:
        return Response.json({ details: 'OpenAI rejected the API key. Check OPENAI_API_KEY.' }, { status: 401 });
      case 403:
      case 404:
        return Response.json({ details: 'Check the API key permissions and the model configured in OPENAI_MODEL.' }, { status: apiError.status });
      case 429:
        return Response.json({ details: 'OpenAI usage limit reached. Check the API project quota or try again later.' }, { status: 429 });
      default:
        return Response.json({ details: 'Failed to get response from OpenAI.' }, { status: 502 });
    }
  }
}
