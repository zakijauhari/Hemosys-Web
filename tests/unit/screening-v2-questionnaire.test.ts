import { describe, expect, it } from 'vitest'
import {
  SCREENING_V2_GROUPS,
  SCREENING_V2_NO_ANSWER,
  SCREENING_V2_QUESTIONS,
  SCREENING_V2_QUESTION_BY_ID,
  SCREENING_V2_QUESTION_BY_NUMBER,
  groupForQuestion,
} from '../../src/features/screening/v2/questionnaire'

describe('kuesioner v2 — struktur', () => {
  it('tepat 30 pertanyaan dengan nomor 1..30 berurutan', () => {
    expect(SCREENING_V2_QUESTIONS).toHaveLength(30)
    expect(SCREENING_V2_QUESTIONS.map((q) => q.number)).toEqual(
      Array.from({ length: 30 }, (_, i) => i + 1),
    )
  })

  it('ID unik dan dapat dicari lewat by-id / by-number', () => {
    const ids = new Set(SCREENING_V2_QUESTIONS.map((q) => q.id))
    expect(ids.size).toBe(30)
    for (const question of SCREENING_V2_QUESTIONS) {
      expect(SCREENING_V2_QUESTION_BY_ID.get(question.id)).toBe(question)
      expect(SCREENING_V2_QUESTION_BY_NUMBER.get(question.number)).toBe(question)
    }
  })

  it('tujuh kelompok dengan jumlah sesuai PDF', () => {
    expect(SCREENING_V2_GROUPS.map((g) => [g.id, g.questionNumbers.length])).toEqual([
      ['nutrition', 6],
      ['ttd', 3],
      ['knowledge', 3],
      ['menstruation', 6],
      ['lifestyle', 3],
      ['medical_history', 4],
      ['symptoms', 5],
    ])
    for (const question of SCREENING_V2_QUESTIONS) {
      expect(groupForQuestion(question.number)?.id).toBe(question.group)
    }
  })

  it('semua pertanyaan required dan punya pilihan', () => {
    for (const question of SCREENING_V2_QUESTIONS) {
      expect(question.required).toBe(true)
      expect(question.options.length).toBeGreaterThan(0)
      expect(question.prompt.length).toBeGreaterThan(0)
    }
  })
})

describe('kuesioner v2 — redaksi & pilihan sesuai PDF', () => {
  const q = (n: number) => SCREENING_V2_QUESTION_BY_NUMBER.get(n)!

  it('Q1–Q6 pola makan', () => {
    expect(q(1).prompt).toBe(
      'Dalam 7 hari terakhir, seberapa sering Anda mengonsumsi lauk sumber zat besi seperti daging, ayam, ikan, atau hati?',
    )
    expect(q(1).options).toEqual(['Tidak pernah', '1–2 hari', '3–4 hari', '5–7 hari'])
    expect(q(3).options).toEqual([
      'Tidak pernah',
      'Jarang',
      'Kadang-kadang',
      'Sering',
    ])
    expect(q(5).options).toEqual(['Tidak', 'Ya, kadang-kadang', 'Ya, rutin'])
    expect(q(6).prompt).toBe(
      'Seberapa sering Anda minum teh atau kopi bersamaan atau segera setelah makan?',
    )
  })

  it('Q7–Q9 TTD (termasuk "Tidak ingat"/"Tidak berlaku")', () => {
    expect(q(7).options).toEqual(['Ya', 'Tidak', 'Tidak ingat'])
    expect(q(8).options).toEqual([
      'Selalu',
      'Sering',
      'Kadang-kadang',
      'Tidak pernah',
      'Tidak berlaku',
    ])
    expect(q(9).options).toEqual([
      'Lupa',
      'Tidak mendapat TTD',
      'Khawatir efek samping',
      'Tidak suka',
      'Tidak merasa perlu',
      'Alasan lain',
      'Tidak berlaku',
    ])
  })

  it('Q13 usia tanpa batas klinis buatan + opsi Belum menstruasi', () => {
    expect(q(13).type).toBe('age_years')
    expect(q(13).options).toEqual(['Belum menstruasi'])
  })

  it('Q15–Q18 riwayat menstruasi', () => {
    expect(q(15).options).toEqual([
      '1–2 hari',
      '3–5 hari',
      '6–7 hari',
      'Lebih dari 7 hari',
    ])
    expect(q(16).options).toEqual([
      'Sedikit',
      'Sedang',
      'Banyak',
      'Sangat banyak',
      'Sulit menilai',
    ])
    expect(q(17).options).toContain(SCREENING_V2_NO_ANSWER)
    expect(q(18).options).toEqual(['Tidak', 'Ya, ringan', 'Ya, sedang', 'Ya, berat'])
  })

  it('Q19–Q25 termasuk opsi "Tidak ingin menjawab" pada pertanyaan sensitif', () => {
    expect(q(19).options).toEqual([
      'Tidak pernah',
      'Pernah, tetapi sudah tidak',
      'Ya, masih',
    ])
    expect(q(20).options).toContain(SCREENING_V2_NO_ANSWER)
    expect(q(21).options).toEqual([
      'Tidak pernah',
      'Pernah satu kali',
      'Pernah lebih dari satu kali',
    ])
    expect(q(23).options).toEqual([
      'Tidak pernah',
      'Anemia',
      'Talasemia atau kelainan darah lain',
      'Tidak tahu',
    ])
    expect(q(25).options).toContain(SCREENING_V2_NO_ANSWER)
  })

  it('Q26–Q30 gejala dan tanda', () => {
    expect(q(26).options).toEqual([
      'Tidak pernah',
      'Kadang-kadang',
      'Sering',
      'Hampir setiap hari',
    ])
    expect(q(29).prompt).toBe(
      'Apakah Anda merasa jantung berdebar atau sesak ketika melakukan aktivitas yang biasanya ringan?',
    )
    expect(q(30).options).toEqual(['Tidak', 'Ya', 'Tidak yakin'])
  })
})