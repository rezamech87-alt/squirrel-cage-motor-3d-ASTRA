export function download(name: string, text: string, type: string) {
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([text], { type })); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const pickText = (f: File | undefined, done: (s: string) => void) => { if (f && f.size < 2e6) void f.text().then(done, () => done("")); else if (f) done(""); };
