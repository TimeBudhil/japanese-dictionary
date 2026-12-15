# 01: Custom ES image

**What to build:** One Elasticsearch image with the kuromoji and ICU plugins, used by both the compose stack and the integration tests (D158).

**Blocked by:** None (can start immediately)

**Covers:** R14.2 [image part], R29.1 [image part]

**Status:** `🟡` in progress (branch `phase/17-sentences-lists-furigana-web-app-t01`)

- [x] The image builds and the server lists the kuromoji and ICU plugins
- [x] The compose stack uses the image
- [x] The shared integration-test base uses the image
- [x] Existing integration tests in both apps still pass
