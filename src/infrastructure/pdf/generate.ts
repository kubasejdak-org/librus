import type { PdfDocument } from "./documents";

// pdfmake and its fonts are bundled with the app (no remote assets) but loaded only when a PDF is generated.
export async function downloadPdf(definition: PdfDocument, fileName: string): Promise<void> {
  const [{ default: pdfMake }, { default: vfs }] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
  ]);
  pdfMake.addVirtualFileSystem(vfs);
  const blob = await pdfMake.createPdf(definition).getBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
