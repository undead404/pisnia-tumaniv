import assert from "node:assert/strict"
import test from "node:test"
import { fetchCanonical } from "./util"

const articleUrl = new URL("https://example.com/wiki/setting/tech/article")

function html(body: string) {
  return new Response(body, { headers: { "Content-Type": "text/html" } })
}

test("fetchCanonical treats an article's canonical link as metadata", async (t) => {
  const response = html(`<head><link rel="canonical" href="${articleUrl}"></head>`)
  const fetch = t.mock.method(globalThis, "fetch", async () => response)

  const requestedUrl = new URL(`${articleUrl}.html`)
  assert.equal(await fetchCanonical(requestedUrl), response)
  assert.deepEqual(
    fetch.mock.calls.map((call) => call.arguments[0]),
    [requestedUrl.href],
  )
})

test("fetchCanonical follows Quartz's legacy alias redirect", async (t) => {
  const aliasUrl = new URL("./Article", articleUrl)
  const alias = html(`<head>
<link rel="canonical" href="../../setting/tech/article">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=../../setting/tech/article">
</head>`)
  const article = html(`<head><link rel="canonical" href="${articleUrl}"></head>`)
  const fetch = t.mock.method(globalThis, "fetch", async (url: string) =>
    url === aliasUrl.href ? alias : article,
  )

  assert.equal(await fetchCanonical(aliasUrl), article)
  assert.deepEqual(
    fetch.mock.calls.map((call) => call.arguments[0]),
    [aliasUrl.href, articleUrl.href],
  )
})
