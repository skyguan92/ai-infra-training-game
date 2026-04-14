import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

export interface DocChunk {
  filePath: string;
  title: string;
  category: string;
  vendor: string;
  content: string; // markdown body (without frontmatter)
}

/**
 * Recursively walk a directory and return all file paths matching a given extension.
 */
function walkDir(dir: string, ext: string): string[] {
  const results: string[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkDir(fullPath, ext));
    } else if (entry.isFile() && entry.name.endsWith(ext)) {
      results.push(fullPath);
    }
  }
  return results;
}

/**
 * Load all markdown files from `baseDir` recursively, parse YAML frontmatter
 * with gray-matter, and return an array of DocChunk objects.
 */
export function loadKnowledgeBase(baseDir: string): DocChunk[] {
  const mdFiles = walkDir(baseDir, '.md');
  const docs: DocChunk[] = [];

  for (const filePath of mdFiles) {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = matter(raw);

    const relativePath = path.relative(baseDir, filePath);

    docs.push({
      filePath: relativePath,
      title: (parsed.data.title as string) ?? '',
      category: (parsed.data.category as string) ?? '',
      vendor: (parsed.data.vendor as string) ?? '',
      content: parsed.content.trim(),
    });
  }

  return docs;
}
