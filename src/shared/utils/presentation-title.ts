/** `Robotik_Modul_3.pptx` → `Robotik Modul 3` */
export function presentationTitleFromFileName(fileName: string): string {
  const leaf = fileName.split(/[/\\]/).pop() ?? fileName;
  const withoutExt = leaf.replace(/\.[^.]+$/, "");
  const titled = withoutExt.replace(/_+/g, " ").replace(/\s+/g, " ").trim();
  return titled.slice(0, 180) || "Sunum";
}
