import { describe, expect, it, vi } from 'vitest'
import {
  createTokenHarborProvider,
  parseTokenHarborResponse,
  TokenHarborProvider,
} from '../../functions/api/ai/_lib/tokenharbor'
import { readTokenHarborConfig } from '../../functions/api/ai/_lib/config'
import { REQUIRED_DISCLAIMER } from '../../functions/api/ai/_lib/output'
import { runExplanation } from '../../functions/api/ai/_lib/run'
import { TOKENHARBOR_SYSTEM_PROMPT } from '../../functions/api/ai/_lib/prompt'
import type { AiExplanationInput } from '../../functions/api/ai/_lib/types'

const env = {
  TOKENHARBOR_API_KEY: 'key-uji-palsu',
  TOKENHARBOR_BASE_URL: 'https://tokenharbor.ai/v1',
  TOKENHARBOR_MODEL: 'deepseek-v4.1-flash',
}

const input: AiExplanationInput = {
  findings: [
    {
      code: 'reported_frequent_fatigue',
      description: 'Responden melaporkan sering merasa lelah.',
    },
  ],
  hbStatus: 'not_assessed',
}

function validOutput() {
  return {
    summary: 'Kelelahan yang sering dilaporkan perlu diperhatikan.',
    findings_explained: [
      {
        finding_code: 'reported_frequent_fatigue',
        explanation: 'Kamu melaporkan sering merasa lelah.',
      },
    ],
    education_links: [],
    next_steps: [],
    disclaimer: REQUIRED_DISCLAIMER,
  }
}

function completion(content: unknown, finishReason = 'stop'): Response {
  return new Response(
    JSON.stringify({
      model: 'mimo-v2.6-flash',
      choices: [
        {
          message: {
            content:
              typeof content === 'string' ? content : JSON.stringify(content),
          },
          finish_reason: finishReason,
        },
      ],
    }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  )
}

function errorResponse(status: number): Response {
  return new Response(
    JSON.stringify({ error: 'provider-secret-detail' }),
    { status, headers: { 'content-type': 'application/json' } },
  )
}

interface FetchCall {
  url: string
  init: RequestInit
}

function createFetch(
  handler: (url: string, init: RequestInit) => Promise<Response>,
) {
  const calls: FetchCall[] = []
  const fetchImpl = vi.fn(async (url: string | URL, init?: RequestInit) => {
    const resolvedUrl = typeof url === 'string' ? url : url.toString()
    const resolvedInit = init ?? {}
    calls.push({ url: resolvedUrl, init: resolvedInit })
    return handler(resolvedUrl, resolvedInit)
  })
  return { fetchImpl: fetchImpl as unknown as typeof fetch, calls }
}

function config() {
  const result = readTokenHarborConfig(env)
  if (!result.ok) throw new Error('config uji tidak valid')
  return result.config
}

describe('TokenHarborProvider', () => {
  it('membangun request URL, header, dan body sesuai kontrak', async () => {
    const { fetchImpl, calls } = createFetch(async () => completion(validOutput()))
    const provider = new TokenHarborProvider(config(), fetchImpl)
    const controller = new AbortController()

    await provider.generate(input, controller.signal)

    expect(calls).toHaveLength(1)
    const call = calls[0]
    expect(call?.url).toBe('https://tokenharbor.ai/v1/chat/completions')
    expect(call?.init.method).toBe('POST')
    expect(call?.init.signal).toBe(controller.signal)

    const headers = call?.init.headers as Record<string, string>
    expect(headers.Authorization).toBe('Bearer key-uji-palsu')
    expect(headers['Content-Type']).toBe('application/json')
    expect(headers['X-TH-Cache-Control']).toBe('force-refresh')

    const body = JSON.parse(String(call?.init.body)) as {
      model: string
      messages: Array<{ role: string; content: string }>
      temperature: number
      max_tokens: number
      stream: boolean
    }
    expect(body.model).toBe('deepseek-v4.1-flash')
    expect(body.stream).toBe(false)
    expect(body.temperature).toBe(0.2)
    expect(body.max_tokens).toBe(1200)
    expect(body.messages).toHaveLength(2)
    expect(body.messages[0]?.role).toBe('system')
    expect(body.messages[0]?.content).toContain(REQUIRED_DISCLAIMER)
    expect(body.messages[1]?.role).toBe('user')
    expect(body.messages[1]?.content).toContain('reported_frequent_fatigue')
    expect(body.messages[1]?.content).not.toMatch(/name|email|userId|token/i)
  })

  it('meneruskan followUp tervalidasi ke prompt user', async () => {
    const { fetchImpl, calls } = createFetch(async () => completion(validOutput()))
    const provider = new TokenHarborProvider(config(), fetchImpl)
    await provider.generate(
      { ...input, followUp: 'discuss_with_health_worker' },
      new AbortController().signal,
    )
    const body = JSON.parse(String(calls[0]?.init.body)) as {
      messages: Array<{ role: string; content: string }>
    }
    expect(body.messages[1]?.content).toContain(
      '"follow_up":"discuss_with_health_worker"',
    )
  })

  it('melaporkan requested/returned model dan finish reason', async () => {
    const { fetchImpl } = createFetch(async () => completion(validOutput()))
    const provider = new TokenHarborProvider(config(), fetchImpl)
    const captured: Array<{
      returnedModel: string | null
      finishReason: string | null
    }> = []
    await provider.generate(input, new AbortController().signal, (metadata) => {
      captured.push(metadata)
    })
    expect(provider.requestedModel).toBe('deepseek-v4.1-flash')
    expect(captured).toEqual([
      { returnedModel: 'mimo-v2.6-flash', finishReason: 'stop' },
    ])
  })

  it('meneruskan TOKENHARBOR_TIMEOUT_MS ke timer runExplanation', async () => {
    const { fetchImpl } = createFetch(async () => completion(validOutput()))
    const provider = createTokenHarborProvider(
      { ...env, TOKENHARBOR_TIMEOUT_MS: '20000' },
      fetchImpl,
    )
    expect(provider.timeoutMs).toBe(20000)
    const spy = vi.spyOn(globalThis, 'setTimeout')
    try {
      const result = await runExplanation({ provider, input })
      expect(result).toMatchObject({ ok: true, providerId: 'tokenharbor' })
      const call = spy.mock.calls.find(
        (entry) => typeof entry[1] === 'number' && entry[1] === 20000,
      )
      expect(call).toBeDefined()
    } finally {
      spy.mockRestore()
    }
  })

  it('mengembalikan output valid melalui runExplanation', async () => {
    const { fetchImpl } = createFetch(async () => completion(validOutput()))
    const provider = createTokenHarborProvider(env, fetchImpl)
    const result = await runExplanation({ provider, input })
    expect(result).toMatchObject({ ok: true, providerId: 'tokenharbor' })
    if (result.ok) {
      expect(result.output).toEqual(validOutput())
    }
  })

  it('menolak output yang tidak sesuai schema input', async () => {
    const { fetchImpl } = createFetch(async () =>
      completion({
        ...validOutput(),
        findings_explained: [
          { finding_code: 'invented_finding', explanation: 'Tidak boleh.' },
        ],
      }),
    )
    const provider = createTokenHarborProvider(env, fetchImpl)
    const result = await runExplanation({ provider, input })
    expect(result).toMatchObject({ ok: false, reason: 'invalid_output' })
  })

  it('menolak content kosong, bukan JSON, atau tanpa choices', async () => {
    const cases: Response[] = [
      completion(''),
      completion('{bukan json'),
      new Response(JSON.stringify({ choices: [] }), { status: 200 }),
      new Response(JSON.stringify({}), { status: 200 }),
    ]
    for (const response of cases) {
      const { fetchImpl } = createFetch(async () => response)
      const provider = createTokenHarborProvider(env, fetchImpl)
      const result = await runExplanation({ provider, input })
      expect(result).toMatchObject({ ok: false, reason: 'invalid_output' })
    }
  })

  it('menolak message.content yang hilang atau bukan string', async () => {
    const cases: Response[] = [
      new Response(
        JSON.stringify({ choices: [{ message: {}, finish_reason: 'stop' }] }),
        { status: 200 },
      ),
      new Response(
        JSON.stringify({
          choices: [{ message: { content: 42 }, finish_reason: 'stop' }],
        }),
        { status: 200 },
      ),
    ]
    for (const response of cases) {
      const { fetchImpl } = createFetch(async () => response)
      const provider = createTokenHarborProvider(env, fetchImpl)
      const result = await runExplanation({ provider, input })
      expect(result).toMatchObject({ ok: false, reason: 'invalid_output' })
    }
  })

  it('memperlakukan finish_reason length sebagai output gagal', async () => {
    const { fetchImpl } = createFetch(async () =>
      completion(validOutput(), 'length'),
    )
    const provider = createTokenHarborProvider(env, fetchImpl)
    const result = await runExplanation({ provider, input })
    expect(result).toMatchObject({ ok: false, reason: 'invalid_output' })
  })

  it('memetakan status HTTP provider ke provider_error tanpa membocorkan body', async () => {
    for (const status of [400, 401, 402, 403, 429, 500, 503]) {
      const { fetchImpl } = createFetch(async () => errorResponse(status))
      const provider = createTokenHarborProvider(env, fetchImpl)
      const result = await runExplanation({ provider, input })
      expect(result).toMatchObject({
        ok: false,
        reason: 'provider_error',
        providerStatus: status,
      })
      expect(JSON.stringify(result)).not.toContain('provider-secret-detail')
    }
  })

  it('memetakan network error ke provider_error tanpa status', async () => {
    const { fetchImpl } = createFetch(async () => {
      throw new TypeError('network failed')
    })
    const provider = createTokenHarborProvider(env, fetchImpl)
    const result = await runExplanation({ provider, input })
    expect(result).toMatchObject({ ok: false, reason: 'provider_error' })
    if (!result.ok) {
      expect(result.providerStatus).toBeUndefined()
    }
  })

  it('menghormati AbortSignal yang sudah dibatalkan', async () => {
    const { fetchImpl } = createFetch(async (_url, init) => {
      const signal = init.signal
      if (signal?.aborted) throw new DOMException('aborted', 'AbortError')
      return completion(validOutput())
    })
    const provider = new TokenHarborProvider(config(), fetchImpl)
    const controller = new AbortController()
    controller.abort()
    await expect(provider.generate(input, controller.signal)).rejects.toThrow()
  })

  it('timeout runExplanation membatalkan request provider', async () => {
    let aborted = false
    const { fetchImpl } = createFetch(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          const signal = init.signal
          if (!signal) return
          signal.addEventListener('abort', () => {
            aborted = true
            reject(new DOMException('aborted', 'AbortError'))
          })
        }),
    )
    const provider = createTokenHarborProvider(env, fetchImpl)
    const result = await runExplanation({ provider, input, timeoutMs: 20 })
    expect(result).toMatchObject({ ok: false, reason: 'timeout' })
    expect(aborted).toBe(true)
  })
})

describe('parseTokenHarborResponse', () => {
  it('mengembalikan null untuk bentuk respons yang tidak valid', () => {
    expect(parseTokenHarborResponse(null)).toBeNull()
    expect(parseTokenHarborResponse({})).toBeNull()
    expect(parseTokenHarborResponse({ choices: [] })).toBeNull()
    expect(
      parseTokenHarborResponse({
        choices: [{ message: { content: '' }, finish_reason: 'stop' }],
      }),
    ).toBeNull()
    expect(
      parseTokenHarborResponse({
        choices: [{ message: { content: '{}' }, finish_reason: 'length' }],
      }),
    ).toBeNull()
  })
})
