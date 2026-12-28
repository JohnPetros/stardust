import axios from 'axios'

import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import { MethodNotImplementedError } from '@stardust/core/global/errors'
import type { RestClient } from '@stardust/core/global/interfaces'
import { RestResponse } from '@stardust/core/global/responses'

import { REQUEST_TIMEOUT_IN_MILLISECONDS } from '@/constants'
import { CliError } from '@/errors'

const FIRST_REDIRECT_STATUS = 300

type Options = {
  timeoutInMilliseconds?: number
}

type ErrorBody = {
  message?: unknown
  fieldErrors?: { name: string; messages: string[] }[]
}

function readErrorMessage(statusCode: number, content: string): string {
  const fallback = `O Server recusou o pedido com o status HTTP ${statusCode}.`

  try {
    const { message, fieldErrors } = JSON.parse(content) as ErrorBody
    if (typeof message === 'string' && message) return message
    if (Array.isArray(message)) return message.map((issue) => issue.message).join('; ')
    if (!fieldErrors?.length) return fallback

    return fieldErrors
      .map(({ name, messages }) => `${name}: ${messages.join(', ')}`)
      .join('; ')
  } catch {
    return fallback
  }
}

type Connection = {
  baseUrl: string
  headers: Record<string, string>
  queryParams: Record<string, string | string[]>
  timeoutInMilliseconds: number
}

type RequestMethods = Pick<
  RestClient,
  'get' | 'getFile' | 'post' | 'postFormData' | 'patch' | 'put' | 'delete'
>

function buildUrl({ baseUrl, queryParams }: Connection, route: string): URL {
  const url = new URL(`${baseUrl}${route}`)
  for (const [key, value] of Object.entries(queryParams)) {
    for (const item of [value].flat()) url.searchParams.append(key, item)
  }

  return url
}

function createUnreachableError({ baseUrl }: Connection): CliError {
  return new CliError('UNREACHABLE', `O Server não respondeu (${baseUrl}).`)
}

function isRedirect(statusCode: number): boolean {
  return statusCode >= FIRST_REDIRECT_STATUS && statusCode < HTTP_STATUS_CODE.badRequest
}

async function send(
  connection: Connection,
  method: string,
  route: string,
  body?: unknown,
) {
  const hasBody = body !== undefined
  const contentType = hasBody ? { 'Content-Type': 'application/json' } : undefined

  try {
    const url = buildUrl(connection, route)
    connection.queryParams = {}
    const response = await axios.request<string>({
      url: url.href,
      method,
      headers: { ...connection.headers, ...contentType },
      data: hasBody ? JSON.stringify(body) : undefined,
      // The body is read here, so that a broken one is not taken for a result.
      responseType: 'text',
      transformResponse: (content: string) => content,
      // A redirect or a proxy would take the session code to another address.
      maxRedirects: 0,
      proxy: false,
      // A deadline for the whole request: the `timeout` option only limits silence.
      signal: AbortSignal.timeout(connection.timeoutInMilliseconds),
      validateStatus: (status) => !isRedirect(status),
    })

    return { statusCode: response.status, content: response.data }
  } catch {
    // The original error is dropped on purpose: it carries the headers and the body.
    throw createUnreachableError(connection)
  }
}

function parseBody<Body>(connection: Connection, content: string): Body | undefined {
  if (!content) return undefined

  try {
    return JSON.parse(content) as Body
  } catch {
    throw createUnreachableError(connection)
  }
}

async function request<Body>(
  connection: Connection,
  method: string,
  route: string,
  body?: unknown,
): Promise<RestResponse<Body>> {
  const { statusCode, content } = await send(connection, method, route, body)

  if (statusCode >= HTTP_STATUS_CODE.badRequest) {
    const errorMessage = readErrorMessage(statusCode, content)
    return new RestResponse<Body>({ statusCode, errorMessage })
  }

  const parsedBody = parseBody<Body>(connection, content)

  return new RestResponse<Body>({ statusCode, body: parsedBody })
}

// Method syntax: the complexity analyser cannot parse generic arrows in a `.ts` file.
function createRequestMethods(connection: Connection): RequestMethods {
  return {
    async get<Body>(route: string) {
      return await request<Body>(connection, 'GET', route)
    },

    async getFile() {
      throw new MethodNotImplementedError('getFile')
    },

    async post<Body>(route: string, body?: unknown) {
      return await request<Body>(connection, 'POST', route, body)
    },

    async postFormData() {
      throw new MethodNotImplementedError('postFormData')
    },

    async patch<Body>(route: string, body?: unknown) {
      return await request<Body>(connection, 'PATCH', route, body)
    },

    async put<Body>(route: string, body?: unknown) {
      return await request<Body>(connection, 'PUT', route, body)
    },

    async delete<Body>(route: string, body?: unknown) {
      return await request<Body>(connection, 'DELETE', route, body)
    },
  }
}

export const AxiosRestClient = (options: Options = {}): RestClient => {
  const connection: Connection = {
    baseUrl: '',
    headers: {},
    queryParams: {},
    timeoutInMilliseconds:
      options.timeoutInMilliseconds ?? REQUEST_TIMEOUT_IN_MILLISECONDS,
  }

  return {
    ...createRequestMethods(connection),

    setBaseUrl(url: string) {
      connection.baseUrl = url
    },

    setHeader(key: string, value: string) {
      connection.headers[key] = value
    },

    setAuthorization(token: string) {
      connection.headers.Authorization = token
    },

    setQueryParam(key: string, value: string | string[]) {
      connection.queryParams[key] = value
    },

    clearQueryParams() {
      connection.queryParams = {}
    },
  }
}
