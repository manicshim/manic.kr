import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { Pool } from 'pg';
import { documents } from './portfolio-documents';

const model = 'text-embedding-3-small';
const dimensions = 512;
const revision = createHash('sha256')
  .update(JSON.stringify([model, dimensions, documents]))
  .digest('hex');

async function embed(input: string[], apiKey: string): Promise<string[]> {
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ input, model, dimensions }),
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) throw new Error(`Embedding request failed (HTTP ${response.status})`);

  const result: { data: Array<{ index: number; embedding: number[] }> } = await response.json();
  const rows = result.data.sort((a, b) => a.index - b.index);
  if (rows.length !== input.length || rows.some(({ index, embedding }, position) =>
    index !== position || embedding.length !== dimensions ||
    !embedding.every(Number.isFinite) || !embedding.some((value) => value !== 0),
  )) {
    throw new Error('Invalid embedding response');
  }
  return rows.map(({ embedding }) => JSON.stringify(embedding));
}

@Injectable()
export class PortfolioVectors implements OnModuleDestroy {
  private readonly logger = new Logger(PortfolioVectors.name);
  private readonly pool?: Pool;

  constructor() {
    const connectionString = process.env.PORTFOLIO_DATABASE_URL?.trim();
    if (connectionString) {
      this.pool = new Pool({
        connectionString, max: 2, connectionTimeoutMillis: 2_000, statement_timeout: 2_000,
      });
      this.pool.on('error', () => this.logger.warn('Portfolio vector database connection ended'));
    }
  }

  get enabled() {
    return Boolean(this.pool);
  }

  async onModuleDestroy() {
    await this.pool?.end();
  }

  async index(apiKey: string) {
    if (!this.pool) throw new Error('PORTFOLIO_DATABASE_URL is required');
    await this.pool.query('CREATE EXTENSION IF NOT EXISTS vector');
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS portfolio_document_vectors (
        revision text NOT NULL,
        ordinal integer NOT NULL,
        embedding vector(${dimensions}) NOT NULL,
        PRIMARY KEY (revision, ordinal)
      )
    `);
    const { rowCount } = await this.pool.query(
      'SELECT 1 FROM portfolio_document_vectors WHERE revision = $1', [revision],
    );
    if (rowCount === documents.length) return documents.length;

    const embeddings = await embed(documents.map(({ title, text }) => `${title}\n${text}`), apiKey);
    const result = await this.pool.query(`
      INSERT INTO portfolio_document_vectors (revision, ordinal, embedding)
      SELECT $1, (ordinality - 1)::int, value::vector
      FROM unnest($2::text[]) WITH ORDINALITY AS vectors(value, ordinality)
      ON CONFLICT (revision, ordinal) DO UPDATE SET embedding = EXCLUDED.embedding
    `, [revision, embeddings]);
    return result.rowCount;
  }

  async search(question: string, apiKey: string) {
    if (!this.pool) return [];
    try {
      const [embedding] = await embed([question], apiKey);
      const { rows } = await this.pool.query<{ ordinal: number }>(`
        SELECT ordinal FROM portfolio_document_vectors
        WHERE revision = $1 AND (embedding <=> $2::vector) <= $3
        ORDER BY embedding <=> $2::vector, ordinal
        LIMIT 3
      `, [revision, embedding, 0.65]);
      return rows.map(({ ordinal }) => documents[ordinal]).filter(Boolean);
    } catch {
      this.logger.warn('Portfolio semantic search unavailable');
      return [];
    }
  }
}
