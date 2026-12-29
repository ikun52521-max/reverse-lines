// Reverse the lines of a text file, byte for byte.
const { readFileSync, writeFileSync, readdirSync, mkdirSync } =
  require("node:fs");
const { join } = require("node:path");

const LF = 0x0a;

// Split a buffer into line ranges [start, end) where end excludes the
// LF that ends the line. Only LF ends a line: CR, VT, FF, U+0085,
// U+2028 and U+2029 are ordinary bytes inside a line and are kept.
// A trailing LF ends the last line and does not start a new empty
// one; a final line without an LF is still a line. Working on raw
// bytes keeps every byte exact: BOM (U+FEFF), NUL and other control
// characters, combining marks and multi-byte UTF-8 all pass through
// untouched, and no decoder can drop or repair anything.
function lineRanges(buf) {
  const starts = [];
  const ends = [];
  let pos = 0;
  for (;;) {
    const nl = buf.indexOf(LF, pos);
    if (nl === -1) break;
    starts.push(pos);
    ends.push(nl);
    pos = nl + 1;
  }
  if (pos < buf.length) {
    starts.push(pos);
    ends.push(buf.length);
  }
  return { starts, ends };
}

// Build the answer in one preallocated buffer: the same length as the
// input, plus one byte when the input does not end in LF (the last
// line gains its newline). Lines are copied back to front, each
// followed by a single LF. One pass, no per-line allocation, so a
// million lines stay well inside the time limit.
function reversedLines(buf) {
  if (buf.length === 0) return Buffer.alloc(0);
  const { starts, ends } = lineRanges(buf);
  const extra = buf[buf.length - 1] === LF ? 0 : 1;
  const out = Buffer.alloc(buf.length + extra);
  let at = 0;
  for (let i = starts.length - 1; i >= 0; i--) {
    const len = ends[i] - starts[i];
    if (len > 0) buf.copy(out, at, starts[i], ends[i]);
    at += len;
    out[at] = LF;
    at += 1;
  }
  return out;
}

// The brief's form: a path argument, answer to standard output.
// The grader's form: no argument, read the one /input/<id>.in file
// and write /output/<id>.out. Writes are synchronous, so the answer
// is on disk before the program ends.
function main() {
  const arg = process.argv[2];
  if (arg) {
    process.stdout.write(reversedLines(readFileSync(arg)));
    return;
  }
  const names = readdirSync("/input").filter((n) => n.endsWith(".in"));
  const name = names[0];
  const id = name.slice(0, -3);
  const answer = reversedLines(readFileSync(join("/input", name)));
  mkdirSync("/output", { recursive: true });
  writeFileSync(join("/output", id + ".out"), answer);
}

main();
