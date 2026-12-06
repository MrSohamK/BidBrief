import { DocumentError, preparePages, validatePdf } from "./documents";

export async function extractPdf(bytes: Uint8Array) {
  validatePdf(bytes);
  const { getDocument, GlobalWorkerOptions, OPS, version } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  if (typeof window !== "undefined") GlobalWorkerOptions.workerSrc = `/pdf-worker?v=${version}`;
  const loading = getDocument({ data: bytes, useSystemFonts: true, disableFontFace: true, stopAtErrors: true });
  try {
    const doc = await loading.promise;
    if (doc.numPages < 1) throw new DocumentError("This PDF has no pages.");
    if (doc.numPages > 120) throw new DocumentError("This PDF exceeds the 120-page limit. Split it and upload the relevant sections.", "limit");
    const pages: string[] = [];
    const graphics: boolean[] = [];
    for (let index = 1; index <= doc.numPages; index++) {
      const page = await doc.getPage(index);
      const content = await page.getTextContent();
      const text = content.items.flatMap(item => "str" in item ? [item.str + (item.hasEOL ? "\n" : " ")] : []).join("");
      pages.push(text);
      if ((text.match(/[\p{L}\p{N}]/gu)?.length ?? 0) < 24) {
        const ops = await page.getOperatorList();
        graphics.push(ops.fnArray.some(op => op === OPS.paintImageXObject || op === OPS.paintInlineImageXObject || op === OPS.paintImageMaskXObject || op === OPS.paintImageXObjectRepeat || op === OPS.paintImageMaskXObjectRepeat || op === OPS.constructPath));
      } else {
        graphics.push(false);
      }
      page.cleanup();
    }
    return preparePages(pages, graphics);
  } catch (error) {
    if (error instanceof DocumentError) throw error;
    if (error instanceof Error && error.message.startsWith("Setting up fake worker failed:")) {
      throw new DocumentError("The PDF reader could not start. Resume analysis to retry.");
    }
    throw new DocumentError("This PDF could not be opened. Check for corruption or password protection.");
  } finally {
    await loading.destroy().catch(() => {});
  }
}
