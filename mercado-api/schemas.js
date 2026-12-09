import { z } from 'zod'

// Aceita "978..." (13 dígitos) até UPC-A (8-14 dígitos), sempre só números
const codigoBarras = z.string().trim().regex(/^\d{6,14}$/, 'código de barras deve ter entre 6 e 14 dígitos numéricos')

export const paramCodigo = z.object({
  codigo: codigoBarras
})

export const paramCodigoEId = z.object({
  codigo: codigoBarras,
  id: z.coerce.number().int().positive('id do preço inválido')
})

export const corpoProduto = z.object({
  codigo_barras: codigoBarras,
  nome: z.string().trim().min(1, 'nome é obrigatório').max(200),
  categoria: z.string().trim().max(120).nullish(),
  marca: z.string().trim().max(120).nullish(),
  imagem_url: z.string().trim().url('imagem_url deve ser uma URL válida').max(500).nullish().or(z.literal('')),
  nutri_score: z.enum(['A', 'B', 'C', 'D', 'E', 'UNKNOWN', 'NOT-APPLICABLE']).nullish().or(z.literal('')),
  nova_group: z.string().trim().max(10).nullish(),
  alergenos: z.string().trim().max(300).nullish(),
  origem: z.string().trim().max(120).nullish(),
  fonte: z.string().trim().max(60).nullish(),
})

export const corpoPreco = z.object({
  preco: z.number().positive('preco deve ser um número maior que zero').max(1000000),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'data deve estar no formato AAAA-MM-DD'),
})

export const queryPaginacao = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(1).max(100).default(20),
})
