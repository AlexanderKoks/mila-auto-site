/**
 * A tiny in-memory S3 for CI, so photos take the same path as on the hosted site (S3), not the local disk.
 * Only what the site uses: PUT, GET, HEAD and DELETE of one object, path-style addresses. No keys are checked.
 * Run: node tests/fixtures/fake-s3.mjs   (port 9000)
 */
import { createServer } from 'node:http'

const files = new Map()

createServer((req, res) => {
  const key = new URL(req.url, 'http://s3').pathname
  const chunks = []
  req.on('data', (c) => chunks.push(c))
  req.on('end', () => {
    if (req.method === 'PUT') {
      // A chunked body needs decoding. Fail loudly instead of storing a broken photo.
      if (String(req.headers['content-encoding']).includes('aws-chunked')) return res.writeHead(501).end()
      files.set(key, { body: Buffer.concat(chunks), type: req.headers['content-type'] ?? 'application/octet-stream' })
      return res.writeHead(200, { ETag: '"1"' }).end()
    }
    const file = files.get(key)
    if (req.method === 'DELETE') {
      files.delete(key)
      return res.writeHead(204).end()
    }
    if (!file) {
      res.writeHead(404, { 'Content-Type': 'application/xml' })
      return res.end(req.method === 'HEAD' ? undefined : '<Error><Code>NoSuchKey</Code></Error>')
    }
    res.writeHead(200, { 'Content-Type': file.type, 'Content-Length': file.body.length, ETag: '"1"' })
    res.end(req.method === 'HEAD' ? undefined : file.body)
  })
}).listen(9000, () => console.log('fake S3 on http://localhost:9000'))
