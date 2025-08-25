export default class InMemoryFS {
  private map: Map<string, string>;
  private ext: string;

  constructor(partials: Record<string, string>, ext: string) {
    this.map = new Map<string, string>();
    this.ext = ext.startsWith(".") ? ext : `.${ext}`;
    for (const [name, content] of Object.entries(partials || {})) {
      this.map.set(name, content);
      const withExt = name.endsWith(this.ext) ? name : `${name}${this.ext}`;
      this.map.set(withExt, content);
    }
  }

  readFileSync(file: string): string {
    const content = this.map.get(file);
    if (content == null) throw new Error(`Template not found: ${file}`);
    return content;
  }

  existsSync(file: string): boolean {
    return this.map.has(file);
  }

  async readFile(file: string): Promise<string> {
    return this.readFileSync(file);
  }

  async exists(file: string): Promise<boolean> {
    return this.existsSync(file);
  }

  resolve(dir: string, file: string, ext: string): string {
    // Ignore dir since we are in-memory; ensure ext
    const name = file.endsWith(ext) ? file : `${file}${ext}`;
    return name;
  }
}
