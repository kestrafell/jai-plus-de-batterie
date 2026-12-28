// Compiles each story/*.ink to src/story/*.json. Any warning fails the build.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Compiler, CompilerOptions } from 'inkjs/full'

const sources = new URL('../story/', import.meta.url)
const outputs = new URL('../src/story/', import.meta.url)

for (const name of readdirSync(sources).filter((file) => file.endsWith('.ink')).sort()) {
  const problems = []
  const options = new CompilerOptions(null, [], false, (message) => problems.push(message))

  let story = null
  try {
    story = new Compiler(readFileSync(new URL(name, sources), 'utf8'), options).Compile()
  } catch (error) {
    // The compiler also throws once it has reported its errors.
    if (problems.length === 0) problems.push(String(error))
  }

  if (problems.length > 0 || !story) {
    console.error(`${name}: ${problems.join('\n') || 'Ink compilation failed'}`)
    process.exit(1)
  }
  writeFileSync(new URL(name.replace(/\.ink$/, '.json'), outputs), story.ToJson())
}
