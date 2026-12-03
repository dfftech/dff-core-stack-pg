import { Elysia, ParseError } from "elysia";

type BodyHolder = {
  body: unknown;
};

type ParseContext = {
  request: Request;

  contentType?: string;
};

async function parseJsonOrEmpty(context: ParseContext): Promise<unknown> {
  const contentType = context.contentType ?? "";
  const isJson = contentType.includes("application/json");
  if (!isJson) {
    return undefined;
  }
  const text = await context.request.text();
  const trimmed = text.trim();
  if (trimmed === "") {
    return {};
  }
  try {
    return JSON.parse(trimmed);
  } catch (error) {
    throw new ParseError(error as Error);
  }
}

function dropNullFields(body: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(body)) {
    if (value !== null) {
      result[key] = value;
    }
  }
  return result;
}

function defaultEmptyBody(context: BodyHolder): void {
  const body = context.body;
  if (body === undefined || body === null || body === "") {
    context.body = {};
    return;
  }
  const isPlainObject = typeof body === "object" && !Array.isArray(body);
  if (isPlainObject) {
    context.body = dropNullFields(body as Record<string, unknown>);
  }
}

export function emptyBodyPlugin() {
  return new Elysia({ name: "empty-body" }).onParse("global", parseJsonOrEmpty).onTransform("global", defaultEmptyBody);
}
