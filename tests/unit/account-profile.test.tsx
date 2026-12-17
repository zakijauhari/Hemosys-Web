// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { AuthSession } from '@supabase/supabase-js'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../../src/features/auth/auth-context'
import type { AuthContextValue } from '../../src/features/auth/auth-types'
import { ProfilePage } from '../../src/pages/ProfilePage'

const demoSession = {
  access_token: 'token-uji',
  refresh_token: 'refresh',
  expires_in: 3600,
  token_type: 'bearer',
  user: {
    id: '00000000-0000-4000-8000-00000000000a',
    aud: 'authenticated',
    role: 'authenticated',
    email: 'uji-a@contoh.test',
    app_metadata: {},
    user_metadata: { display_name: 'Pengguna Uji' },
    identities: [],
    created_at: '2026-12-14T00:00:00.000Z',
  },
} as unknown as AuthSession

const authValue: AuthContextValue = {
  status: 'authenticated',
  session: demoSession,
  user: demoSession.user,
  signIn: async () => ({ ok: true }),
  signUp: async () => ({ ok: true, requiresEmailConfirmation: false }),
  signOut: async () => ({ ok: true }),
  resendConfirmation: async () => ({ ok: true }),
}

const pendingRequest = {
  id: '00000000-0000-4000-8000-0000000000e1',
  status: 'pending',
  reason_code: null,
  requested_at: '2026-12-14T05:00:00.000Z',
  reviewed_at: null,
  completed_at: null,
}

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response
}

type Handler = () => Response | Promise<Response>

interface ApiHandlers {
  ageBandGet?: Handler
  ageBandPut?: Handler
  deletionGet?: Handler
  deletionPost?: Handler
  deletionDelete?: Handler
}

const ageBandNull: Handler = () =>
  jsonResponse({ age_band: null, declared_at: null })
const deletionEmpty: Handler = () => jsonResponse({ items: [] })

function mockApi(handlers: ApiHandlers = {}) {
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = (init?.method ?? 'GET').toUpperCase()

      if (url.endsWith('/api/account/age-band')) {
        if (method === 'PUT') {
          return (handlers.ageBandPut ?? ageBandNull)()
        }
        return (handlers.ageBandGet ?? ageBandNull)()
      }

      if (url.endsWith('/api/account/deletion-request')) {
        if (method === 'POST') return (handlers.deletionPost ?? deletionEmpty)()
        if (method === 'DELETE') {
          return (handlers.deletionDelete ?? deletionEmpty)()
        }
        return (handlers.deletionGet ?? deletionEmpty)()
      }

      throw new Error(`unexpected request ${method} ${url}`)
    },
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function renderProfile() {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={['/profile']}>
        <ProfilePage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

function typeConfirmation(value: string) {
  fireEvent.change(screen.getByLabelText(/Ketik "HAPUS AKUN"/), {
    target: { value },
  })
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('profil: kelompok usia', () => {
  it('menampilkan nilai dan deklarasi dari API', async () => {
    mockApi({
      ageBandGet: () =>
        jsonResponse({
          age_band: '12_15',
          declared_at: '2026-12-14T05:00:00.000Z',
        }),
    })

    renderProfile()

    expect(await screen.findByText('12–15 tahun')).toBeTruthy()
    expect(screen.getByText(/Dideklarasikan/)).toBeTruthy()
  })

  it('menyimpan perubahan lewat backend dan memperbarui tampilan setelah sukses', async () => {
    const fetchMock = mockApi({
      ageBandGet: () =>
        jsonResponse({
          age_band: '12_15',
          declared_at: '2026-12-14T05:00:00.000Z',
        }),
      ageBandPut: () =>
        jsonResponse({
          age_band: '16_17',
          declared_at: '2026-12-14T05:00:00.000Z',
        }),
    })

    renderProfile()
    expect(await screen.findByText('12–15 tahun')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Ubah kelompok usia' }))
    fireEvent.change(screen.getByLabelText('Kelompok usia'), {
      target: { value: '16_17' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(
      await screen.findByText('Kelompok usia berhasil disimpan.'),
    ).toBeTruthy()
    expect(screen.getByText('16–17 tahun')).toBeTruthy()

    const putCall = fetchMock.mock.calls.find(
      ([, init]) => init?.method === 'PUT',
    )
    expect(JSON.parse(String(putCall?.[1]?.body))).toEqual({
      age_band: '16_17',
    })
    expect(putCall?.[1]?.headers).toMatchObject({
      Authorization: 'Bearer token-uji',
    })
  })

  it('kegagalan simpan menampilkan error dan mempertahankan nilai lama', async () => {
    mockApi({
      ageBandGet: () =>
        jsonResponse({
          age_band: '12_15',
          declared_at: '2026-12-14T05:00:00.000Z',
        }),
      ageBandPut: () => jsonResponse({ error: 'Gagal menyimpan age band' }, 500),
    })

    renderProfile()
    expect(await screen.findByText('12–15 tahun')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Ubah kelompok usia' }))
    fireEvent.change(screen.getByLabelText('Kelompok usia'), {
      target: { value: '16_17' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(await screen.findByText('Gagal menyimpan age band')).toBeTruthy()
    expect(screen.getAllByText('12–15 tahun').length).toBeGreaterThan(0)
    expect(
      (screen.getByLabelText('Kelompok usia') as HTMLSelectElement).value,
    ).toBe('16_17')
  })

  it('kegagalan memuat kelompok usia menampilkan tombol muat ulang', async () => {
    mockApi({
      ageBandGet: () => jsonResponse({ error: 'Gagal membaca age band' }, 500),
    })

    renderProfile()

    expect(await screen.findByText('Gagal membaca age band')).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Coba muat ulang' }),
    ).toBeTruthy()
  })
})

describe('profil: permintaan penghapusan akun', () => {
  it('menampilkan status pending dan dapat membatalkan permintaan', async () => {
    const fetchMock = mockApi({
      deletionGet: () => jsonResponse({ items: [pendingRequest] }),
      deletionDelete: () =>
        jsonResponse({
          request: { ...pendingRequest, status: 'cancelled' },
        }),
    })

    renderProfile()

    expect(await screen.findByText('Menunggu peninjauan')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Batalkan permintaan' }))

    expect(await screen.findByText('Dibatalkan')).toBeTruthy()
    expect(
      screen.getByText('Permintaan penghapusan akun dibatalkan.'),
    ).toBeTruthy()
    const deleteCalls = fetchMock.mock.calls.filter(
      ([, init]) => init?.method === 'DELETE',
    )
    expect(deleteCalls).toHaveLength(1)
  })

  it('mewajibkan frasa HAPUS AKUN dan mengirim permintaan ke backend', async () => {
    const fetchMock = mockApi({
      deletionPost: () => jsonResponse({ request: pendingRequest }, 202),
    })

    renderProfile()

    expect(
      await screen.findByText('Belum ada permintaan penghapusan akun.'),
    ).toBeTruthy()
    const submit = screen.getByRole('button', {
      name: 'Kirim permintaan',
    }) as HTMLButtonElement
    expect(submit.disabled).toBe(true)

    typeConfirmation('hapus akun')
    expect(submit.disabled).toBe(true)

    typeConfirmation('HAPUS AKUN')
    expect(submit.disabled).toBe(false)
    fireEvent.click(submit)

    expect(await screen.findByText('Menunggu peninjauan')).toBeTruthy()
    expect(
      screen.getByText(
        'Permintaan penghapusan akun dikirim dan menunggu peninjauan.',
      ),
    ).toBeTruthy()

    const postCall = fetchMock.mock.calls.find(
      ([, init]) => init?.method === 'POST',
    )
    expect(JSON.parse(String(postCall?.[1]?.body))).toEqual({
      confirmation: 'HAPUS AKUN',
    })
  })

  it('menampilkan batas reautentikasi saat backend menolak sesi lama', async () => {
    mockApi({
      deletionPost: () =>
        jsonResponse(
          { error: 'Autentikasi sudah lama; lakukan reautentikasi' },
          403,
        ),
    })

    renderProfile()
    await screen.findByText('Belum ada permintaan penghapusan akun.')

    typeConfirmation('HAPUS AKUN')
    fireEvent.click(screen.getByRole('button', { name: 'Kirim permintaan' }))

    expect(
      await screen.findByText(/Keluar lalu masuk kembali/),
    ).toBeTruthy()
  })

  it('menampilkan error saat status permintaan gagal dimuat', async () => {
    mockApi({
      deletionGet: () => jsonResponse({ error: 'Gagal membaca permintaan' }, 500),
    })

    renderProfile()

    expect(await screen.findByText('Gagal membaca permintaan')).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Coba muat ulang' }),
    ).toBeTruthy()
  })
})
