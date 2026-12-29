import { fold } from "./evolucaoFilters.ts"

export type Gender = "f" | "m" | ""

export interface DoctorNameParts {
  genero: Gender
  nome: string
  segundoNome: string
  sobrenome: string
  segundoSobrenome: string
}

/** "Dr", "Dra", "Doutora", "Doctor", "Dr(a)", "Prof. Dr."… only at the start. */
const TITLE = /^\s*(dr\s*\(\s*a\s*\)|dr\s*\/\s*a|dra|dr|doutora|doutor|doctora|doctor|profa|prof)(?![\p{L}])\s*[.ª°º]*\s*/iu

/** Words that belong to the word after them: "de la Cruz", "dos Santos". */
const PARTICLES = new Set(["da", "das", "de", "do", "dos", "del", "la", "las", "los", "y", "e", "van", "von", "der", "den", "di", "du", "le", "san", "santa"])

/** Family suffixes stay glued to the surname before them. */
const SUFFIXES = new Set(["filho", "filha", "junior", "jr", "jr.", "neto", "neta", "sobrinho", "ii", "iii", "iv"])

/** Common second given names (pt/es), used to tell "Pedro Henrique Alves" from "Jorge Guerrero Cisneros". */
const GIVEN = new Set(
  ("adriana adriano alberto alejandra alejandro aline amanda amelia ana andre andrea andres angela angelica antonia antonio " +
    "aparecida armando arthur artur augusto barbara beatriz beatris benedito bernardo bianca bruna bruno caio camila camilo carla carlos " +
    "carmen carolina cassia catarina cecilia cesar christian cintia clara claudia claudio cristiane cristiano cristina daniel daniela " +
    "daniele danilo david davi debora denise diego diogo douglas eduarda eduardo elaine eliana elisa elisabete elizabeth emanuel " +
    "emanuela emerson emilia emilio enrique erica erick esperanza estela ester eugenia eugenio fabiana fabio fatima felipe fernanda " +
    "fernando filipe flavia flavio francisca francisco gabriel gabriela geraldo gilberto giovana giovanna gisele giulia gloria " +
    "graca guadalupe guilherme gustavo hector helena heloisa henrique henry hugo humberto igor ignacio ines ingrid isabel isabela " +
    "isabella isadora ivan izabel jaime janaina javier jessica joana joao joaquim joaquin jonas jonathan jorge jose josefa juan " +
    "julia juliana julio karen karina katia larissa laura lais leandro leonardo leticia lidia ligia lilian livia lorena lorenzo " +
    "lourdes luana lucas lucia luciana luciano lucio luis luisa luiz luiza manuel manuela marcela marcelo marcia marcio marco " +
    "marcos margarida maria mariana marina mario marta martin mateus matheus mauricio mauro mayara mercedes michele miguel milena " +
    "miriam monica murilo natalia nathalia nelson nicolas nicole nilton otavio oscar pablo paola patricia paula paulo pedro pietra " +
    "priscila rafael rafaela ramiro ramon raquel raul rayssa rebeca regina reinaldo renan renata renato ricardo rita roberta roberto " +
    "rocio rodrigo rogerio romulo rosa rosana ruben rubens ruth sabrina samuel sandra sara sarah sebastian sergio silvana silvia " +
    "simone sofia soledad sonia sophia stefany stephanie sueli susana suzana tais talita tamara tania tatiana teresa thais thiago " +
    "thomas tiago valentina valeria vanessa vera veronica victor vicente victoria vinicius virginia vitor vitoria viviane wagner " +
    "wallace walter wellington wesley william wilson yasmin yolanda ximena").split(" ")
)

/** Second names that start with a particle: "Maria de Fátima", "Ana do Carmo". */
const GIVEN_PHRASES = new Set(["de fatima", "de lourdes", "do carmo", "das gracas", "del carmen", "de jesus", "do socorro", "de los angeles"])

const isGiven = (unit: string) => GIVEN.has(fold(unit)) || GIVEN_PHRASES.has(fold(unit))

function capitalize(word: string, index: number): string {
  const lower = word.toLocaleLowerCase("pt-BR")
  // mixed case was typed on purpose ("McDonald")
  if (word !== lower && word !== word.toLocaleUpperCase("pt-BR")) return word
  if (index > 0 && PARTICLES.has(lower) && lower !== "san" && lower !== "santa") return lower
  if (/^(ii|iii|iv)$/.test(lower)) return lower.toUpperCase()
  return lower.replace(/(^|[-'’.])(\p{L})/gu, (_, sep: string, letter: string) => sep + letter.toLocaleUpperCase("pt-BR"))
}

/** Groups particles and suffixes with their word, so they are never split apart. */
function toUnits(words: string[]): string[] {
  const units: string[] = []
  let pending: string[] = []
  for (const word of words) {
    const key = fold(word)
    if (units.length > 0 && SUFFIXES.has(key) && pending.length === 0) {
      units[units.length - 1] += ` ${word}`
    } else if (PARTICLES.has(key)) {
      pending.push(word)
    } else {
      units.push([...pending, word].join(" "))
      pending = []
    }
  }
  if (pending.length > 0) {
    if (units.length > 0) units[units.length - 1] += ` ${pending.join(" ")}`
    else units.push(pending.join(" "))
  }
  return units
}

function stripTitles(input: string): { rest: string; genero: Gender } {
  let rest = input.normalize("NFC").replace(/[\s\u00a0]+/g, " ").trim()
  let genero: Gender = ""
  for (let match = TITLE.exec(rest); match; match = TITLE.exec(rest)) {
    const title = match[1].toLowerCase()
    if (/^(dra|doutora|doctora)$/.test(title)) genero = "f"
    else if (/^(dr|doutor|doctor)$/.test(title)) genero = "m"
    rest = rest.slice(match[0].length)
  }
  return { rest, genero }
}

/** Splits anything a person may type into its parts. No word of the name is ever dropped. */
export function parseDoctorName(input: string): DoctorNameParts {
  const { rest, genero } = stripTitles(input)

  // "Silva Santos, João Carlos" -> surnames were written first
  const comma = rest.split(",").map((part) => part.trim()).filter(Boolean)
  const tidy = (text: string) =>
    text
      .replace(/["“”()[\]{}<>;:!?*_|\\]+/g, " ")
      .replace(/\.(?=\p{L}{2})/gu, ". ")
      .split(/[\s,]+/)
      .filter((word) => /[\p{L}\p{N}]/u.test(word))

  const suffixOnly = comma.length === 2 && SUFFIXES.has(fold(comma[1]))
  const surnameFirst = comma.length === 2 && !suffixOnly
  const words = surnameFirst ? [...tidy(comma[1]), ...tidy(comma[0])] : tidy(rest)
  const units = toUnits(words.map(capitalize))

  const [nome = "", ...others] = units
  let second: string[] = []
  if (surnameFirst) {
    const surnames = toUnits(tidy(comma[0]).map((w, i) => capitalize(w, i + 1))).length
    second = others.splice(0, Math.max(0, others.length - surnames))
  } else {
    // consecutive given names, always leaving at least one surname
    while (others.length > 1 && isGiven(others[0])) second.push(others.shift()!)
  }
  const [sobrenome = "", ...more] = others

  return { genero, nome, segundoNome: second.join(" "), sobrenome, segundoSobrenome: more.join(" ") }
}

export function genderTitle(genero: Gender): string {
  return genero === "f" ? "Dra." : genero === "m" ? "Dr." : ""
}

/** The name printed on reports: title, first, second, both surnames. */
export function doctorFullName(parts: DoctorNameParts): string {
  return [genderTitle(parts.genero), parts.nome, parts.segundoNome, parts.sobrenome, parts.segundoSobrenome]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ")
}

/** Identity of a doctor: ignores title, accents, case, punctuation and extra spaces. */
export function doctorKey(name: string): string {
  return fold(stripTitles(name).rest).replace(/[.,]/g, " ").replace(/\s+/g, " ").trim()
}
