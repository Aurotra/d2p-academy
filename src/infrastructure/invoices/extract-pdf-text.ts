import "server-only";

type PdfTextItem = { str?: string };

/**
 * Reads the first pages of a text-based invoice PDF.
 * Scanned images return an empty string; matching then falls back to the file name.
 */
export async function extractPdfText(bytes: Uint8Array): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loadingTask = pdfjs.getDocument({
    data: bytes.slice(),
    isEvalSupported: false,
    useSystemFonts: true,
  });
  const document = await loadingTask.promise;
  const pageCount = Math.min(document.numPages, 2);
  const pages: string[] = [];

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    const line = (content.items as PdfTextItem[])
      .map((item) => item.str ?? "")
      .join(" ");
    pages.push(line);
  }

  await document.destroy();
  return pages.join("\n").slice(0, 20_000);
}
