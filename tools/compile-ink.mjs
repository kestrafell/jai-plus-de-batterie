// Compiles story/nuit.ink to src/story/nuit.json. Any warning fails the build.
import { readFileSync, writeFileSync } from 'node:fs'
import { Compiler, CompilerOptions } from 'inkjs/full'

const source = new URL('../story/nuit.ink', import.meta.url)
const output = new URL('../src/story/nuit.json', import.meta.url)

const problems = []
const options = new CompilerOptions(null, [], false, (message) => problems.push(message))

let story = null
try {
  story = new Compiler(readFileSync(source, 'utf8'), options).Compile()
} catch (error) {
  // The compiler also throws once it has reported its errors.
  if (problems.length === 0) problems.push(String(error))
}

if (problems.length > 0 || !story) {
  console.error(problems.join('\n') || 'Ink compilation failed')
  process.exit(1)
}
writeFileSync(output, story.ToJson())
