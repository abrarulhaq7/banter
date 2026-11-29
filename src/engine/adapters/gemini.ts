import { EngineError } from '../errors';

import { postJson, requestImages, throwForStatus, type Adapter } from './http';

/**
 * How much a Gemini model thinks before answering. By default the Flash models think for about
 * 2,000 tokens, which took 25 to 30 seconds for a few short lines; at "low" the same request
 * took 3 to 4 seconds (measured 2026-11-28). Every Gemini model accepts "low" ("minimal" is
 * not accepted by 3.8 Flash and the Gemini 4 models); Flash-Lite already thinks least by
 * default, so it is left alone.
 */
export function geminiThinking(model: string): { generation_config?: { thinking_level: 'low' } } {
  return model.includes('flash-lite') ? {} : { generation_config: { thinking_level: 'low' } };
}

/** Gemini, through the Interactions API. */
export const geminiAdapter: Adapter = async (request) => {
  const posted = await postJson(
    'https://generativelanguage.googleapis.com/v1beta/interactions',
    { 'x-goog-api-key': request.key, 'Api-Revision': '2026-05-20' },
    {
      model: request.model,
      // Google keeps a copy of each request by default. Screenshots show other people, so no.
      store: false,
      system_instruction: request.system,
      input: [
        { type: 'text', text: request.user },
        ...requestImages(request).map((image) => ({ type: 'image', data: image.base64, mime_type: image.mediaType })),
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: request.schema.schema,
      },
      ...geminiThinking(request.model),
    },
    request,
  );
  throwForStatus('gemini', posted);

  const body = posted.body as {
    status?: string;
    steps?: { type?: string; content?: { type?: string; text?: string }[] }[];
  };

  const text = (body?.steps ?? [])
    .filter((step) => step.type === 'model_output')
    .flatMap((step) => step.content ?? [])
    .filter((part) => part.type === 'text' && typeof part.text === 'string')
    .map((part) => part.text)
    .join('');

  if (body?.status === 'incomplete') {
    throw new EngineError('unreadable', { detail: 'gemini incomplete answer' });
  }
  if (!text) {
    // Gemini gives no text when its safety system blocks an answer.
    throw new EngineError(body?.status === 'failed' ? 'provider_down' : 'refused', {
      detail: `gemini returned no text (status ${body?.status ?? 'unknown'})`,
    });
  }
  return text;
};
