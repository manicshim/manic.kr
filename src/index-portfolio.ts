import { PortfolioVectors } from './portfolio-vectors';

async function main() {
  const vectors = new PortfolioVectors();
  try {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) throw new Error('OPENAI_API_KEY is required');
    const count = await vectors.index(apiKey);
    console.log(`Portfolio vector index ready (${count} documents)`);
  } finally {
    await vectors.onModuleDestroy();
  }
}

void main().catch((error: unknown) => {
  const message = error instanceof Error && error.message.endsWith(' is required')
    ? error.message : 'Portfolio indexing failed. Check database access and embedding configuration.';
  console.error(message);
  process.exitCode = 1;
});
