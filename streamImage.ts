import { createParser } from "eventsource-parser";
import { flushSync } from "react-dom";

export type GenerateBody = {
  prompt: string;
  style?: string;
  aspectRatio?: string;
  enhance?: boolean;
};

async function readErrorMessage(res: Response): Promise<string> {
  const text = await res.text().catch(() => "");
  try {
    const j = JSON.parse(text);
    return j.error?.message || j.error || j.message || `HTTP ${res.status}`;
  } catch {
    return text?.slice(0, 300) || `HTTP ${res.status}`;
  }
}

async function streamOnce(
  endpoint: string,
  body: GenerateBody,
  onFrame: (dataUrl: string, isFinal: boolean) => void,
): Promise<void> {
  console.log("[client] stream start", body);
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, stream: true }),
  });
  if (!res.ok || !res.body) {
    const msg = await readErrorMessage(res);
    throw new Error(msg);
  }
  let sawCompleted = false;
  let sawAny = false;
  const parser = createParser({
    onEvent(event) {
      if (
        event.event !== "image_generation.partial_image" &&
        event.event !== "image_generation.completed"
      )
        return;
      let payload: { b64_json?: string };
      try {
        payload = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!payload.b64_json) return;
      sawAny = true;
      const isFinal = event.event === "image_generation.completed";
      flushSync(() => onFrame(`data:image/png;base64,${payload.b64_json}`, isFinal));
      if (isFinal) sawCompleted = true;
    },
  });
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      parser.feed(value);
    }
  } finally {
    reader.cancel().catch(() => {});
  }
  console.log("[client] stream end", { sawCompleted, sawAny });
  if (!sawCompleted) {
    throw new Error(sawAny ? "Stream ended before final image" : "Stream produced no image data");
  }
}

async function generateNonStreaming(
  endpoint: string,
  body: GenerateBody,
  onFrame: (dataUrl: string, isFinal: boolean) => void,
): Promise<void> {
  console.log("[client] non-stream start", body);
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, stream: false }),
  });
  if (!res.ok) throw new Error(await readErrorMessage(res));
  const j = (await res.json()) as { dataUrl?: string };
  if (!j.dataUrl) throw new Error("Image service returned no image");
  onFrame(j.dataUrl, true);
}

export async function streamImage(
  endpoint: string,
  body: GenerateBody,
  onFrame: (dataUrl: string, isFinal: boolean) => void,
): Promise<void> {
  try {
    await streamOnce(endpoint, body, onFrame);
    return;
  } catch (err) {
    console.warn("[client] stream attempt 1 failed:", err);
  }
  // Retry streaming once
  try {
    await streamOnce(endpoint, body, onFrame);
    return;
  } catch (err) {
    console.warn("[client] stream attempt 2 failed, falling back to non-streaming:", err);
  }
  // Fall back to non-streaming
  await generateNonStreaming(endpoint, body, onFrame);
}
