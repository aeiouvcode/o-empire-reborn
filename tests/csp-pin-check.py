#!/usr/bin/env python3
"""Fail a page whose CSP style-src pin does not match its own inline style block.

A page can serve valid HTML, a 200, and no design at all: if the CSP meta pins a sha256 that
is not the hash of the inline <style> block, the browser refuses the WHOLE block and the page
renders as unstyled HTML. Every other check we run passes that page - the bytes are served,
the markup is valid, the response is 200. The only thing that catches it is hashing the block
the way the browser does and comparing it to the pin.

Usage:
    python3 tests/csp-pin-check.py path/to/index.html [more.html ...]

Exit status is 1 if any page has a style-src pin that does not match its block, or if a page
carries a <style> block and no style-src pin at all while its CSP names default-src 'none'
(which refuses inline styles outright).
"""
import base64
import hashlib
import re
import sys


def inline_blocks(html):
    return re.findall(r"<style[^>]*>(.*?)</style>", html, re.S)


def pins(html):
    return re.findall(r"style-src[^;\"']*'sha256-([^']+)'", html)


def check(path):
    html = open(path, encoding="utf-8").read()
    blocks = inline_blocks(html)
    if not blocks:
        return None, "no inline style block"
    hashes = [base64.b64encode(hashlib.sha256(b.encode("utf-8")).digest()).decode() for b in blocks]
    found = pins(html)
    if not found:
        if "default-src 'none'" in html:
            return False, ("carries a style block and no style-src pin, and its CSP is "
                           "default-src 'none' - the block cannot apply")
        return None, "no style-src pin (no inline styles are restricted)"
    for h in hashes:
        if h not in found:
            return False, ("block %s is not among the pins %s - this page serves valid HTML, "
                           "a 200, and no design" % (h, ", ".join(p[:12] + "..." for p in found)))
    return True, "%d block(s) match the pin" % len(hashes)


def main(argv):
    bad = 0
    for path in argv:
        ok, why = check(path)
        status = "PASS" if ok else ("SKIP" if ok is None else "FAIL")
        if ok is False:
            bad += 1
        print("%-52s %-4s %s" % (path, status, why))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
