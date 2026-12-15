import { describe, expect, it } from 'vitest'
import {
  answersFromRows,
  createEmptyAnswers,
  formatQuestionAnswer,
  getConsistencyNotice,
  normalizeAnswersToSubmission,
  QUESTION_SECTIONS,
  QUESTIONNAIRE_QUESTIONS,
  submissionToAnswerRows,
  validateSubmission,
  type QuestionnaireAnswers,
  type QuestionnaireSubmission,
} from '../../src/features/screening/questionnaire'
import {
  getFirstErrorQuestion,
  isValidDateInput,
  REQUIRED_MESSAGE,
  validateQuestionnaire,
  validateSection,
} from '../../src/features/screening/validation'

function completeSubmission(): QuestionnaireSubmission {
  return {
    ...normalizeAnswersToSubmission(completeAnswers()),
    q19: { hb_g_dl: null, examination_date: null },
    q20: { weight_kg: null, height_cm: null, muac_cm: null },
  }
}

function completeAnswers(): QuestionnaireAnswers {
  return {
    ...createEmptyAnswers(),
    q1: 14,
    q2: 'ya',
    q3: 12,
    q4: 'tidak_pernah',
    q5: 'tidak_pernah',
    q6: 'tidak_pernah',
    q7: 'tidak_pernah',
    q8: 'setiap_hari',
    q9: 'setiap_hari',
    q10: 'setiap_hari',
    q11: 'tidak_pernah',
    q12: 'tidak',
    q13: 'tidak_pernah',
    q14: 'ya',
    q15: 'tidak',
    q16: 'ya',
    q17: 'selalu_rutin',
    q18: 'tidak',
  }
}

describe('instrumen kuesioner SIRANI', () => {
  it('memuat tepat 20 pertanyaan dalam lima bagian dengan urutan yang benar', () => {
    expect(QUESTIONNAIRE_QUESTIONS).toHaveLength(20)
    expect(QUESTIONNAIRE_QUESTIONS.map((question) => question.number)).toEqual(
      Array.from({ length: 20 }, (_, index) => index + 1),
    )
    expect(QUESTION_SECTIONS.map((section) => section.id)).toEqual([
      'A',
      'B',
      'C',
      'D',
      'E',
    ])
    expect(QUESTION_SECTIONS.map((section) => section.title)).toEqual([
      'Data Responden',
      'Keluhan yang Dirasakan',
      'Kebiasaan Makan dan Minum',
      'Menstruasi dan Tablet Tambah Darah',
      'Pemeriksaan Kesehatan',
    ])
    expect(QUESTION_SECTIONS[1].instruction).toBe(
      'Dalam 1 bulan terakhir, apakah kamu mengalami keluhan berikut?',
    )
    expect(
      QUESTION_SECTIONS.map((section) => section.questionNumbers.length),
    ).toEqual([3, 4, 6, 4, 3])
  })

  it('mempertahankan teks pertanyaan sesuai sumber', () => {
    expect(QUESTIONNAIRE_QUESTIONS.map((question) => question.text)).toEqual([
      'Usia kamu saat ini:',
      'Apakah kamu sudah mengalami menstruasi?',
      'Kapan pertama kali kamu mengalami menstruasi?',
      'Merasa cepat lelah saat melakukan kegiatan sehari-hari.',
      'Merasa lemas atau kurang bertenaga.',
      'Sering merasa pusing atau sakit kepala.',
      'Sulit berkonsentrasi saat belajar atau beraktivitas.',
      'Seberapa sering kamu mengonsumsi lauk sumber protein hewani, seperti ikan, ayam, daging, atau telur?',
      'Seberapa sering kamu mengonsumsi sayuran?',
      'Seberapa sering kamu mengonsumsi buah?',
      'Apakah kamu sering melewatkan waktu makan utama (sarapan, makan siang, atau makan malam)?',
      'Apakah kamu pernah membatasi makan secara berlebihan untuk menurunkan berat badan?',
      'Seberapa sering kamu minum teh atau kopi berdekatan dengan waktu makan?',
      'Apakah menstruasimu biasanya datang secara teratur?',
      'Apakah darah menstruasimu biasanya terasa lebih banyak atau berlangsung lebih lama dibanding biasanya?',
      'Apakah kamu pernah menerima Tablet Tambah Darah (TTD) dari sekolah atau fasilitas kesehatan?',
      'Jika pernah menerima TTD, seberapa sering kamu meminumnya sesuai anjuran yang diberikan?',
      'Apakah kamu pernah menjalani pemeriksaan hemoglobin (Hb)?',
      'Jika pernah, tuliskan hasil Hb dan tanggal pemeriksaan (bila diketahui):',
      'Data pengukuran oleh petugas (jika tersedia):',
    ])
  })

  it('mempertahankan pilihan jawaban sesuai sumber', () => {
    const optionLabels = (number: number) => {
      const question = QUESTIONNAIRE_QUESTIONS.find(
        (item) => item.number === number,
      )
      return question?.kind === 'single'
        ? question.options.map((option) => option.label)
        : []
    }

    expect(optionLabels(2)).toEqual(['Ya', 'Belum'])
    expect(optionLabels(3)).toEqual([])
    for (const number of [4, 5, 6, 7, 11, 13]) {
      expect(optionLabels(number)).toEqual([
        'Tidak pernah',
        'Kadang-kadang',
        'Sering',
      ])
    }
    for (const number of [8, 9, 10]) {
      expect(optionLabels(number)).toEqual([
        'Setiap hari',
        '3–6 kali seminggu',
        '1–2 kali seminggu',
        'Jarang/tidak pernah',
      ])
    }
    expect(optionLabels(12)).toEqual(['Ya', 'Tidak'])
    expect(optionLabels(14)).toEqual([
      'Ya',
      'Tidak',
      'Tidak tahu',
      'Belum menstruasi',
    ])
    expect(optionLabels(15)).toEqual([
      'Ya',
      'Tidak',
      'Tidak tahu',
      'Belum menstruasi',
    ])
    expect(optionLabels(16)).toEqual(['Ya', 'Tidak', 'Tidak ingat'])
    expect(optionLabels(17)).toEqual([
      'Selalu/rutin',
      'Kadang-kadang',
      'Tidak pernah diminum',
      'Belum pernah menerima TTD',
    ])
    expect(optionLabels(18)).toEqual(['Ya', 'Tidak', 'Tidak ingat'])
  })

  it('menandai Q1–Q18 wajib dan Q19–Q20 opsional', () => {
    expect(
      QUESTIONNAIRE_QUESTIONS.filter((question) => question.required).map(
        (question) => question.number,
      ),
    ).toEqual(Array.from({ length: 18 }, (_, index) => index + 1))
    expect(
      QUESTIONNAIRE_QUESTIONS.filter((question) => !question.required).map(
        (question) => question.number,
      ),
    ).toEqual([19, 20])
  })
})

describe('validasi kuesioner', () => {
  it('mewajibkan Q1–Q18 tanpa mewajibkan Q19–Q20', () => {
    const errors = validateQuestionnaire(createEmptyAnswers())

    expect(Object.keys(errors)).toHaveLength(18)
    expect(errors.q1).toBe(REQUIRED_MESSAGE)
    expect(errors.q18).toBe(REQUIRED_MESSAGE)
    expect(errors.q19Hb).toBeUndefined()
    expect(errors.q19Date).toBeUndefined()
    expect(errors.q20Weight).toBeUndefined()
    expect(getFirstErrorQuestion(errors)).toBe(1)
  })

  it('menerima jawaban lengkap tanpa data pemeriksaan', () => {
    expect(validateQuestionnaire(completeAnswers())).toEqual({})
  })

  it('menerima Q19 dan Q20 yang hanya terisi sebagian', () => {
    const answers = completeAnswers()
    answers.q19 = { hb: 11.5, examinationDate: '' }
    answers.q20 = { weightKg: null, heightCm: 152.4, lilaCm: null }

    expect(validateQuestionnaire(answers)).toEqual({})
  })

  it('menolak angka, tanggal, dan usia yang tidak valid secara teknis', () => {
    const answers = completeAnswers()
    answers.q1 = 12.5
    answers.q19 = { hb: -1, examinationDate: '2026-02-30' }
    answers.q20 = { weightKg: 0, heightCm: Number.NaN, lilaCm: -2 }

    const errors = validateQuestionnaire(answers)

    expect(errors.q1).toBe('Masukkan usia dalam bilangan bulat.')
    expect(errors.q19Hb).toBe('Masukkan hasil Hb yang valid.')
    expect(errors.q19Date).toBe('Masukkan tanggal pemeriksaan yang valid.')
    expect(errors.q20Weight).toBe('Masukkan berat badan yang valid.')
    expect(errors.q20Height).toBe('Masukkan tinggi badan yang valid.')
    expect(errors.q20Lila).toBe('Masukkan lingkar lengan atas yang valid.')
  })

  it('memvalidasi tanggal kalender yang nyata', () => {
    expect(isValidDateInput('2026-02-28')).toBe(true)
    expect(isValidDateInput('2024-02-29')).toBe(true)
    expect(isValidDateInput('2026-02-29')).toBe(false)
    expect(isValidDateInput('2026-2-1')).toBe(false)
    expect(isValidDateInput('')).toBe(false)
  })

  it('memvalidasi bagian secara terpisah', () => {
    const answers = completeAnswers()
    answers.q8 = null

    expect(Object.keys(validateSection('A', answers))).toHaveLength(0)
    expect(validateSection('C', answers)).toEqual({ q8: REQUIRED_MESSAGE })
  })

  it('tidak mengubah jawaban Q3 berdasarkan Q2', () => {
    const answers = completeAnswers()
    answers.q2 = 'belum'
    answers.q3 = 12

    expect(validateQuestionnaire(answers)).toEqual({})
    expect(answers.q3).toBe(12)
    expect(getConsistencyNotice(answers)).toContain('tidak ada jawaban yang diubah otomatis')
  })

  it('menampilkan peringatan konsistensi tanpa memblokir validasi', () => {
    const answers = completeAnswers()
    answers.q2 = 'ya'
    answers.q3 = 'belum_menstruasi'

    expect(validateQuestionnaire(answers)).toEqual({})
    expect(getConsistencyNotice(answers)).toContain(
      'Q2 menjawab "Ya", sedangkan Q3 memilih "Belum menstruasi"',
    )
  })
})

describe('ringkasan jawaban', () => {
  it('menampilkan nilai parsial Q19 dan Q20 dengan penanda kosong', () => {
    const answers = completeAnswers()
    answers.q19 = { hb: 11.5, examinationDate: '' }
    answers.q20 = { weightKg: 45.5, heightCm: null, lilaCm: null }
    const q19 = QUESTIONNAIRE_QUESTIONS[18]
    const q20 = QUESTIONNAIRE_QUESTIONS[19]

    expect(formatQuestionAnswer(q19, answers)).toBe(
      'Hasil Hb: 11,5 g/dL; Tanggal pemeriksaan: Tidak diisi',
    )
    expect(formatQuestionAnswer(q20, answers)).toBe(
      'Berat badan: 45,5 kg; Tinggi badan: Tidak diisi; LILA: Tidak diisi',
    )
  })

  it('menampilkan Q19 dan Q20 kosong sebagai tidak diisi', () => {
    const answers = completeAnswers()

    expect(formatQuestionAnswer(QUESTIONNAIRE_QUESTIONS[18], answers)).toBe(
      'Tidak diisi',
    )
    expect(formatQuestionAnswer(QUESTIONNAIRE_QUESTIONS[19], answers)).toBe(
      'Tidak diisi',
    )
  })

  it('menampilkan Q3 sebagai usia atau belum menstruasi', () => {
    const answers = completeAnswers()
    const question = QUESTIONNAIRE_QUESTIONS[2]

    expect(formatQuestionAnswer(question, answers)).toBe('12 tahun')
    answers.q3 = 'belum_menstruasi'
    expect(formatQuestionAnswer(question, answers)).toBe('Belum menstruasi')
  })
})

describe('kontrak submit (frontend + backend)', () => {
  it('menerima pengisian lengkap dengan Q19/Q20 kosong', () => {
    const result = validateSubmission(completeSubmission())
    expect(result.valid).toBe(true)
    expect(result.unknownKeys).toEqual([])
    expect(result.errors).toEqual({})
  })

  it('menerima Q19/Q20 yang hanya terisi sebagian', () => {
    const answers = completeSubmission()
    answers.q19 = { hb_g_dl: 11.5, examination_date: null }
    answers.q20 = { weight_kg: null, height_cm: 152, muac_cm: null }

    expect(validateSubmission(answers).valid).toBe(true)
  })

  it('menolak key jawaban yang tidak dikenal', () => {
    const result = validateSubmission({ ...completeSubmission(), user_id: 'x' })
    expect(result.valid).toBe(false)
    expect(result.unknownKeys).toEqual(['user_id'])

    const nested = validateSubmission({
      ...completeSubmission(),
      q19: { hb_g_dl: 11, examination_date: null, user_id: 'x' },
    })
    expect(nested.valid).toBe(false)
    expect(nested.unknownKeys).toEqual(['q19.user_id'])

    const nested20 = validateSubmission({
      ...completeSubmission(),
      q20: { weight_kg: 1, height_cm: null, muac_cm: null, note: 'x' },
    })
    expect(nested20.valid).toBe(false)
    expect(nested20.unknownKeys).toEqual(['q20.note'])
  })

  it('menolak tipe dan nilai jawaban yang tidak valid', () => {
    const bad = validateSubmission({ ...completeSubmission(), q4: 'selalu' })
    expect(bad.valid).toBe(false)
    expect(bad.errors.q4).toBe('Pilihan jawaban tidak valid.')

    const badQ1 = validateSubmission({ ...completeSubmission(), q1: 12.5 })
    expect(badQ1.errors.q1).toBe('Masukkan usia dalam bilangan bulat.')

    const badDate = validateSubmission({
      ...completeSubmission(),
      q19: { hb_g_dl: null, examination_date: '2026-02-30' },
    })
    expect(badDate.errors.q19Date).toBe(
      'Masukkan tanggal pemeriksaan yang valid.',
    )

    const badWeight = validateSubmission({
      ...completeSubmission(),
      q20: { weight_kg: -1, height_cm: null, muac_cm: null },
    })
    expect(badWeight.errors.q20Weight).toBe('Masukkan berat badan yang valid.')
  })

  it('menormalisasi jawaban internal menjadi payload submit', () => {
    const answers = completeAnswers()
    answers.q19 = { hb: 11.5, examinationDate: '2026-12-10' }
    answers.q20 = { weightKg: 45.5, heightCm: null, lilaCm: 24 }

    const submission = normalizeAnswersToSubmission(answers)

    expect(submission.q1).toBe(14)
    expect(submission.q3).toBe(12)
    expect(submission.q19).toEqual({
      hb_g_dl: 11.5,
      examination_date: '2026-12-10',
    })
    expect(submission.q20).toEqual({
      weight_kg: 45.5,
      height_cm: null,
      muac_cm: 24,
    })
  })

  it('memetakan submit menjadi baris jawaban database', () => {
    const rows = submissionToAnswerRows(completeSubmission())

    expect(rows).toHaveLength(18)
    const q1 = rows.find((row) => row.question_number === 1)
    expect(q1?.numeric_value).toBe(14)
    expect(q1?.unit).toBe('tahun')
    const q2 = rows.find((row) => row.question_number === 2)
    expect(q2?.answer_code).toBe('ya')
    expect(q2?.answer_text).toBe('Ya')
  })

  it('memetakan Q3 belum menstruasi dan Q19/Q20 parsial ke baris benar', () => {
    const answers = completeSubmission()
    answers.q3 = 'belum_menstruasi'
    answers.q19 = { hb_g_dl: 11.5, examination_date: '2026-12-10' }
    answers.q20 = { weight_kg: 45.5, height_cm: null, muac_cm: null }

    const rows = submissionToAnswerRows(answers)
    const q3 = rows.find((row) => row.question_number === 3)
    expect(q3?.answer_code).toBe('belum_menstruasi')
    expect(q3?.answer_text).toBe('Belum menstruasi')

    const q19Hb = rows.find((row) => row.sub_field === 'hb_value_g_dl')
    expect(q19Hb?.numeric_value).toBe(11.5)
    expect(q19Hb?.unit).toBe('g/dL')
    const q19Date = rows.find((row) => row.sub_field === 'hb_test_date')
    expect(q19Date?.answer_text).toBe('2026-12-10')
    const q20Weight = rows.find((row) => row.sub_field === 'weight_kg')
    expect(q20Weight?.numeric_value).toBe(45.5)
    expect(rows.find((row) => row.sub_field === 'height_cm')).toBeUndefined()
  })

  it('membangun kembali jawaban dari baris database', () => {
    const original = completeAnswers()
    original.q3 = 'belum_menstruasi'
    original.q19 = { hb: 11.5, examinationDate: '' }
    original.q20 = { weightKg: null, heightCm: 152, lilaCm: null }

    const rebuilt = answersFromRows(
      submissionToAnswerRows(normalizeAnswersToSubmission(original)),
    )

    expect(rebuilt.q1).toBe(14)
    expect(rebuilt.q3).toBe('belum_menstruasi')
    expect(rebuilt.q18).toBe('tidak')
    expect(rebuilt.q19.hb).toBe(11.5)
    expect(rebuilt.q20.heightCm).toBe(152)
    expect(rebuilt.q20.lilaCm).toBeNull()
  })
})
