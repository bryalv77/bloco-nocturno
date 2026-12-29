const PARTICLES = new Set(["da", "das", "de", "do", "dos", "e"])

/** "MARIA DA SILVA" -> "Maria da Silva" */
export function formatName(name: string): string {
  return name
    .trim()
    .toLocaleLowerCase("pt-BR")
    .split(/\s+/)
    .map((word, index) =>
      index > 0 && PARTICLES.has(word)
        ? word
        : word.replace(/(^|[-'’])(\p{L})/gu, (_, sep: string, letter: string) =>
            sep + letter.toLocaleUpperCase("pt-BR")
          )
    )
    .join(" ")
}
