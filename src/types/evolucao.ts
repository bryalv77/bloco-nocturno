export const MAX_EVOLUCAO_PHOTOS = 6

export interface EvolucaoFormData {
  data: string
  paciente: string
  medicoResponsavel: string
  plantonista: string
  /** Doctor keys; the names above stay as text for reports and deleted doctors. */
  medicoResponsavelId?: string | null
  plantonistaId?: string | null
  cirurgia: string
  evolucao: string
  conduta: string
  observacoes: string
  fotos: string[]
  /** Print the hospital logo on this report. */
  comLogo?: boolean
}

export interface EvolucaoRecord extends EvolucaoFormData {
  id: string
  createdAt: number
  updatedAt: number
  createdBy: string | null
  /** Set while a public link exists. */
  shareToken?: string | null
}

export const SHARE_DAYS = 90

/** Read-only copy published under compartidos/{token}. */
export interface SharedReport {
  expiraEm: number
  dados: EvolucaoFormData & { logo?: string }
}

export const EMPTY_EVOLUCAO_FORM: EvolucaoFormData = {
  data: "",
  paciente: "",
  medicoResponsavel: "",
  plantonista: "",
  cirurgia: "",
  evolucao: "",
  conduta: "",
  observacoes: "",
  fotos: [],
}
