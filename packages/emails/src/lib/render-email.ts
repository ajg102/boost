import type { ReactElement } from "react";
import { renderAsync } from "@react-email/render";

export interface RenderedEmail {
  html: string;
  text: string;
}

export async function renderEmail(node: ReactElement): Promise<RenderedEmail> {
  const [html, text] = await Promise.all([
    renderAsync(node, { pretty: true }),
    renderAsync(node, { plainText: true }),
  ]);

  return { html, text };
}
