const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
require('reflect-metadata');
const { PortfolioQaController } = require('../dist/portfolio-qa.controller');
const { PortfolioVectors } = require('../dist/portfolio-vectors');

const html = readFileSync(join(__dirname, '..', 'public', 'index.html'), 'utf8');

test('public portfolio questions return relevant sources and unsupported questions abstain', async () => {
  delete process.env.OPENAI_API_KEY;
  const controller = new PortfolioQaController({ enabled: false });
  for (const [question, anchor] of [
    ['Travel Atlas에 어떤 지도 기능이 있나요?', '#travel-atlas'],
    ['간호사 교대 근무를 어떻게 보여주나요?', '#duty-project'],
    ['클라우드 인프라 경험은?', '#about'],
  ]) {
    const result = await controller.ask(question);
    assert.equal(result.mode, 'search');
    assert.equal(result.sources[0].href, anchor);
    assert.match(html, new RegExp(`id="${anchor.slice(1)}"`));
  }
  assert.equal((await controller.ask('Java와 Spring Boot를 썼나요?')).mode, 'unanswered');
  await assert.rejects(controller.ask(' '.repeat(2)), { status: 400 });
});

test('semantic evidence can answer a paraphrase and sources only reference retrieved documents', async (t) => {
  process.env.OPENAI_API_KEY = 'test-placeholder';
  t.after(() => delete process.env.OPENAI_API_KEY);
  const semantic = { title: 'Travel Atlas', href: '#travel-atlas', text: '여행 사진을 지도로 봅니다.' };
  const controller = new PortfolioQaController({ enabled: true, search: async () => [semantic] });
  const mockResponse = (sources) => Response.json({
    status: 'completed',
    output: [{ type: 'message', content: [
      { type: 'output_text', text: JSON.stringify({ answer: '사진을 장소별로 봅니다.', sources }) },
    ] }],
  });
  const fetch = t.mock.method(global, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    const request = JSON.parse(options.body);
    assert.equal(request.store, false);
    assert.deepEqual(JSON.parse(request.input).evidence, [{ id: 0, title: semantic.title, text: semantic.text }]);
    return mockResponse([0]);
  });
  const result = await controller.ask('사진첩을 장소별로 볼 수 있나요?');
  assert.equal(result.mode, 'generated');
  assert.deepEqual(result.sources, [{ title: semantic.title, href: semantic.href }]);
  fetch.mock.mockImplementation(async () => mockResponse([7]));
  assert.equal((await controller.ask('사진첩을 장소별로 볼 수 있나요?')).mode, 'search');
  fetch.mock.mockImplementation(async () => new Response(null, { status: 503 }));
  assert.equal((await controller.ask('Duty 근무표')).mode, 'search');
});

test('pgvector indexes the corpus and retrieves nearest evidence', {
  skip: !process.env.PORTFOLIO_TEST_DATABASE_URL,
}, async (t) => {
  process.env.PORTFOLIO_DATABASE_URL = process.env.PORTFOLIO_TEST_DATABASE_URL;
  const vectors = new PortfolioVectors();
  t.after(async () => {
    delete process.env.PORTFOLIO_DATABASE_URL;
    await vectors.onModuleDestroy();
  });
  const mock = t.mock.method(global, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/embeddings');
    const { input, dimensions } = JSON.parse(options.body);
    return Response.json({ data: input.map((text, index) => {
      const embedding = Array(dimensions).fill(0);
      embedding[/^Travel Atlas\n|^사진첩/.test(text) ? 0 : 1] = 1;
      return { index, embedding };
    }).reverse() });
  });
  assert.equal(await vectors.index('test-placeholder'), 5);
  const calls = mock.mock.callCount();
  assert.equal(await vectors.index('test-placeholder'), 5);
  assert.equal(mock.mock.callCount(), calls);
  const evidence = await vectors.search('사진첩을 돌아볼 수 있나요?', 'test-placeholder');
  assert.deepEqual(evidence.map(({ title }) => title), ['Travel Atlas']);
});
