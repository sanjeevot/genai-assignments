import { TestCase } from '../schemas'

const XRAY_BASE_URL = (process.env.XRAY_API_BASE_URL || 'https://xray.cloud.getxray.app').replace(/\/+$/, '')

export class XrayError extends Error {
  constructor(message: string, public status: number) {
    super(message)
  }
}

export function isXrayEnabled(): boolean {
  return Boolean(process.env.XRAY_CLIENT_ID?.trim() && process.env.XRAY_CLIENT_SECRET?.trim())
}

function getErrorMessage(body: string): string {
  try {
    const data = JSON.parse(body)
    if (typeof data === 'string') return data
    const messages = [
      ...(Array.isArray(data.errorMessages) ? data.errorMessages : []),
      ...Object.values(data.errors || {})
    ]
    return messages.join('; ') || data.message || body.slice(0, 300)
  } catch {
    return body.slice(0, 300)
  }
}

async function authenticate(): Promise<string> {
  const response = await fetch(`${XRAY_BASE_URL}/api/v1/authenticate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      client_id: process.env.XRAY_CLIENT_ID,
      client_secret: process.env.XRAY_CLIENT_SECRET
    }),
    signal: AbortSignal.timeout(20_000)
  }).catch((err: Error) => {
    throw new XrayError(`Could not reach Xray Cloud: ${err.message}`, 502)
  })

  const body = await response.text()
  if (!response.ok) {
    throw new XrayError(`Xray authentication failed: ${getErrorMessage(body)}`, response.status)
  }

  let token: unknown
  try {
    token = JSON.parse(body)
  } catch {
    token = body
  }
  if (typeof token !== 'string' || !token.trim()) {
    throw new XrayError('Xray authentication returned an invalid token.', 502)
  }
  return token.trim()
}

interface XrayImportResponse {
  testIssues?: Array<{ id?: string | number; key?: string }>
}

export async function importManualTests(projectKey: string, cases: TestCase[]) {
  const token = await authenticate()
  const tests = cases.map(testCase => ({
    testtype: 'Manual',
    steps: (testCase.steps.length > 0 ? testCase.steps : [testCase.title]).map((action, index, steps) => ({
      action,
      data: testCase.testData || '',
      result: index === steps.length - 1 ? testCase.expectedResult : 'Step completed successfully'
    })),
    jira: {
      fields: {
        project: { key: projectKey },
        summary: `${testCase.id}: ${testCase.title}`,
        description: `Generated test case ${testCase.id}\nCategory: ${testCase.category}`,
        issuetype: { name: 'Test' }
      }
    }
  }))

  const response = await fetch(`${XRAY_BASE_URL}/api/v2/import/test/bulk`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ tests }),
    signal: AbortSignal.timeout(30_000)
  }).catch((err: Error) => {
    throw new XrayError(`Could not reach Xray Cloud: ${err.message}`, 502)
  })

  const body = await response.text()
  if (!response.ok) {
    throw new XrayError(`Xray test import failed: ${getErrorMessage(body)}`, response.status)
  }

  let result: XrayImportResponse
  try {
    result = JSON.parse(body) as XrayImportResponse
  } catch {
    throw new XrayError('Xray returned an invalid response while importing tests.', 502)
  }

  if (!Array.isArray(result.testIssues)) {
    throw new XrayError('Xray did not return the created test issues.', 502)
  }
  if (result.testIssues.length !== cases.length) {
    const createdKeys = result.testIssues.map(issue => issue.key).filter(Boolean).join(', ')
    throw new XrayError(
      `Xray imported ${result.testIssues.length} of ${cases.length} selected test cases.${createdKeys ? ` Created: ${createdKeys}` : ''}`,
      502
    )
  }

  return result.testIssues.map(issue => {
    if (!issue.key) {
      throw new XrayError('Xray returned a test issue without a Jira key.', 502)
    }
    return { key: issue.key }
  })
}
