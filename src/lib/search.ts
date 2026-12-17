import { z } from "zod"

export const landingSearchSchema = z.object({
  ref: z.string().optional().catch(undefined),
})

export const loginSearchSchema = z.object({
  redirect: z.string().optional().catch(undefined),
})

export const signupSearchSchema = z.object({
  redirect: z.string().optional().catch(undefined),
})

export type LandingSearch = z.output<typeof landingSearchSchema>
export type LoginSearch = z.output<typeof loginSearchSchema>
export type SignupSearch = z.output<typeof signupSearchSchema>
