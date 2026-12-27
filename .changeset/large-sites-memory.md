---
"@anyseo/cli": patch
---

`anyseo check` and `anyseo diff` no longer run out of memory on sites with thousands of pages. Each page kept its whole HTML in memory after it was read.
