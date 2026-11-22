const { describe, it, afterEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const moecounter = require('../src/index.js');

const API_URL = 'https://api.sefinek.net/api/v2/moecounter';
const MOCK_SVG = '<svg xmlns="http://www.w3.org/2000/svg"><text>mock</text></svg>';

const mockFetch = (status = 200, body = MOCK_SVG) => mock.method(globalThis, 'fetch', async () => ({
	ok: status >= 200 && status < 300,
	status,
	statusText: status === 200 ? 'OK' : 'Error',
	text: async () => body,
}));

afterEach(() => mock.restoreAll());


describe('version', () => {
	it('matches package.json', () => {
		const { version } = require('../package.json');
		assert.equal(moecounter.version, version);
	});
});


describe('local()', () => {
	it('returns url without fetch when svg is false', async () => {
		const fetch = mock.method(globalThis, 'fetch');

		const result = await moecounter.local({ number: 42, svg: false });

		assert.equal(fetch.mock.callCount(), 0);
		assert.ok(result.url.includes(API_URL));
		assert.equal(result.svg, undefined);
	});

	it('builds correct url with all params', async () => {
		const result = await moecounter.local({ number: 1234, length: 8, theme: 'default', pixelated: true, svg: false });
		const url = new URL(result.url);

		assert.equal(url.searchParams.get('number'), '1234');
		assert.equal(url.searchParams.get('length'), '8');
		assert.equal(url.searchParams.get('theme'), 'default');
		assert.equal(url.searchParams.get('pixelated'), 'true');
	});

	it('returns svg when svg is true', async () => {
		const fetch = mockFetch();

		const result = await moecounter.local({ number: 99, svg: true });

		assert.ok(result.url.includes(API_URL));
		assert.equal(result.svg, MOCK_SVG);
		assert.equal(fetch.mock.callCount(), 1);
	});

	it('throws on non-ok response', async () => {
		mockFetch(500);

		await assert.rejects(moecounter.local({ number: 1, svg: true }), /Request failed\. Status code: 500/);
	});

	it('filters out null and undefined params', async () => {
		const result = await moecounter.local({ number: 5, theme: undefined, length: null, svg: false });
		const url = new URL(result.url);

		assert.equal(url.searchParams.has('theme'), false);
		assert.equal(url.searchParams.has('length'), false);
		assert.equal(url.searchParams.get('number'), '5');
	});
});


describe('remote()', () => {
	it('includes @name in the url path', async () => {
		const result = await moecounter.remote({ name: 'my-counter', svg: false });

		assert.ok(result.url.includes('/@my-counter'));
	});

	it('does not include name as a query param', async () => {
		const result = await moecounter.remote({ name: 'test-123', svg: false });
		const url = new URL(result.url);

		assert.equal(url.searchParams.has('name'), false);
	});

	it('builds correct url with all params', async () => {
		const result = await moecounter.remote({ name: 'abc', length: 10, theme: 'miku', pixelated: false, svg: false });
		const url = new URL(result.url);

		assert.ok(result.url.includes('/@abc'));
		assert.equal(url.searchParams.get('length'), '10');
		assert.equal(url.searchParams.get('theme'), 'miku');
		assert.equal(url.searchParams.get('pixelated'), 'false');
	});

	it('returns svg when svg is true', async () => {
		const fetch = mockFetch();

		const result = await moecounter.remote({ name: 'test', svg: true });

		assert.ok(result.url.includes('/@test'));
		assert.equal(result.svg, MOCK_SVG);
		assert.equal(fetch.mock.callCount(), 1);
	});

	it('throws on non-ok response', async () => {
		mockFetch(404);

		await assert.rejects(moecounter.remote({ name: 'missing', svg: true }), /Request failed\. Status code: 404/);
	});
});
