/** Before/after versions of a small module: edits, additions, a removal and whitespace/case-only changes. */
export const SAMPLE_ORIGINAL = `// Greeting utilities
const DEFAULT_GREETING = "Hello";

function greet(name) {
  return DEFAULT_GREETING + ", " + name;
}

function farewell(name) {
    return "Goodbye, " + name;
}

module.exports = { greet, farewell };
`;

export const SAMPLE_MODIFIED = `// Greeting utilities
const DEFAULT_GREETING = "Hi";

export function greet(name, greeting = DEFAULT_GREETING) {
  return \`\${greeting}, \${name}!\`;
}

function farewell(name) {
  return "Goodbye, " + name;
}

export function shout(text) {
  return text.toUpperCase();
}
`;
