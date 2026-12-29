import { readFileSync } from 'node:fs'
import { parseCompanies } from '../src/data/companies.ts'

export const csv = readFileSync(new URL('../data/companies.csv', import.meta.url), 'utf8')
export const companies = parseCompanies(csv)
