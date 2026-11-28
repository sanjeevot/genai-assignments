import express from 'express'
import { z } from 'zod'
import { isXrayEnabled, importManualTests, XrayError } from '../jira/xrayClient'
import { TestCaseSchema } from '../schemas'

export const xrayRouter = express.Router()

const ImportTestsSchema = z.object({
  projectKey: z.string().trim().regex(/^[A-Za-z0-9_]+$/, 'Invalid Jira project key'),
  cases: z.array(TestCaseSchema).min(1, 'Select at least one test case').max(50, 'At most 50 test cases can be approved at once')
})

xrayRouter.post('/tests', async (req, res) => {
  if (!isXrayEnabled()) {
    res.status(503).json({ error: 'Xray Cloud is not configured. Set XRAY_CLIENT_ID and XRAY_CLIENT_SECRET on the server.' })
    return
  }

  const parsed = ImportTestsSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues.map(issue => issue.message).join(', ') })
    return
  }

  try {
    const tests = await importManualTests(parsed.data.projectKey, parsed.data.cases)
    res.json({ tests })
  } catch (err) {
    if (err instanceof XrayError) {
      res.status(err.status >= 400 && err.status < 600 ? err.status : 502).json({ error: err.message })
      return
    }
    console.error('Xray import error:', err)
    res.status(500).json({ error: 'Unexpected error importing tests to Xray Cloud.' })
  }
})
