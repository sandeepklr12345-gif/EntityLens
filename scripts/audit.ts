import { profile } from '../src/data/profile.ts'
import { companies } from './snapshot.ts'

console.log(JSON.stringify(profile(companies), null, 2))
