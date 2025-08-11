// Lightweight PDF text extraction using pdfjs-dist
import * as pdfjsLib from "pdfjs-dist";
// Use CDN worker to avoid bundler resolution issues
const CDN_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

pdfjsLib.GlobalWorkerOptions.workerSrc = CDN_WORKER as unknown as string;

export async function extractTextFromPdf(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let text = "";

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item: any) => ("str" in item ? item.str : ""))
      .filter(Boolean);
    text += strings.join(" ") + "\n\n";
  }

  return text.trim();
}
