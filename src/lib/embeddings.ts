// Simple embedding using character frequency + bigram approach
// This creates a deterministic 1024-dimensional embedding vector
export async function generateEmbedding(text: string): Promise<number[]> {
  const dimension = 1024;
  const vector = new Array(dimension).fill(0);

  const normalized = text.toLowerCase().trim();
  if (!normalized) return vector;

  // Character frequency features (first 256 dimensions)
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i) % 256;
    vector[code] += 1;
  }

  // Bigram features (next 256 dimensions)
  for (let i = 0; i < normalized.length - 1; i++) {
    const bigram =
      (normalized.charCodeAt(i) * 31 + normalized.charCodeAt(i + 1)) % 256;
    vector[256 + bigram] += 1;
  }

  // Trigram features (next 256 dimensions)
  for (let i = 0; i < normalized.length - 2; i++) {
    const trigram =
      (normalized.charCodeAt(i) * 31 * 31 +
        normalized.charCodeAt(i + 1) * 31 +
        normalized.charCodeAt(i + 2)) %
      256;
    vector[512 + trigram] += 1;
  }

  // Word-level features (next 256 dimensions)
  const words = normalized.split(/\s+/);
  for (const word of words) {
    let hash = 0;
    for (let i = 0; i < word.length; i++) {
      hash = (hash * 31 + word.charCodeAt(i)) % 256;
    }
    vector[768 + hash] += 1;
  }

  // Normalize the vector
  const magnitude = Math.sqrt(
    vector.reduce((sum: number, val: number) => sum + val * val, 0)
  );
  if (magnitude > 0) {
    for (let i = 0; i < dimension; i++) {
      vector[i] = vector[i] / magnitude;
    }
  }

  return vector;
}

export function chunkText(
  text: string,
  chunkSize: number = 500,
  overlap: number = 100
): string[] {
  const chunks: string[] = [];
  if (!text || text.length === 0) return chunks;

  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    const chunk = text.slice(start, end).trim();
    if (chunk.length > 0) {
      chunks.push(chunk);
    }
    start += chunkSize - overlap;
  }

  return chunks;
}
