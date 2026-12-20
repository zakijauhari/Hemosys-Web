// Spesifikasi pertanyaan SIRANI v2 — diturunkan langsung dari "Skrining Anemia.pdf".
// Redaksi, urutan, dan pilihan jawaban mengikuti dokumen asli. ID pertanyaan stabil
// (jangan diubah) karena dipakai pada penyimpanan jawaban, evidence, dan AI input.

export const SCREENING_V2_VERSION = '2.0'
export const SCREENING_V2_QUESTION_COUNT = 30

export type ScreeningV2GroupId =
  | 'nutrition'
  | 'ttd'
  | 'knowledge'
  | 'menstruation'
  | 'lifestyle'
  | 'medical_history'
  | 'symptoms'

export interface ScreeningV2Group {
  id: ScreeningV2GroupId
  label: string
  questionNumbers: readonly number[]
}

export const SCREENING_V2_GROUPS: readonly ScreeningV2Group[] = [
  {
    id: 'nutrition',
    label: 'Pola makan dan asupan gizi',
    questionNumbers: [1, 2, 3, 4, 5, 6],
  },
  { id: 'ttd', label: 'Konsumsi TTD', questionNumbers: [7, 8, 9] },
  { id: 'knowledge', label: 'Pengetahuan', questionNumbers: [10, 11, 12] },
  {
    id: 'menstruation',
    label: 'Riwayat menstruasi',
    questionNumbers: [13, 14, 15, 16, 17, 18],
  },
  {
    id: 'lifestyle',
    label: 'Riwayat hidup/kebiasaan',
    questionNumbers: [19, 20, 21],
  },
  {
    id: 'medical_history',
    label: 'Riwayat penyakit',
    questionNumbers: [22, 23, 24, 25],
  },
  {
    id: 'symptoms',
    label: 'Gejala dan tanda anemia',
    questionNumbers: [26, 27, 28, 29, 30],
  },
]

export type ScreeningV2InputType = 'single_choice' | 'age_years'

export interface ScreeningV2Question {
  id: string
  number: number
  group: ScreeningV2GroupId
  prompt: string
  type: ScreeningV2InputType
  options: readonly string[]
  required: boolean
}

// Pilihan "tidak menjawab" pada pertanyaan sensitif, persis seperti dokumen.
export const SCREENING_V2_NO_ANSWER = 'Tidak ingin menjawab'
// Q7 memakai "Tidak ingat" (bukan "tidak ingin menjawab").
export const SCREENING_V2_AGE_OPTION_NOT_YET = 'Belum menstruasi'

export const SCREENING_V2_QUESTIONS: readonly ScreeningV2Question[] = [
  {
    id: 'q01_animal_iron_frequency',
    number: 1,
    group: 'nutrition',
    prompt:
      'Dalam 7 hari terakhir, seberapa sering Anda mengonsumsi lauk sumber zat besi seperti daging, ayam, ikan, atau hati?',
    type: 'single_choice',
    options: ['Tidak pernah', '1–2 hari', '3–4 hari', '5–7 hari'],
    required: true,
  },
  {
    id: 'q02_plant_iron_frequency',
    number: 2,
    group: 'nutrition',
    prompt:
      'Seberapa sering Anda mengonsumsi tempe, tahu, kacang-kacangan, atau sayuran hijau tua?',
    type: 'single_choice',
    options: ['Tidak pernah', '1–2 hari', '3–4 hari', '5–7 hari'],
    required: true,
  },
  {
    id: 'q03_vitamin_c_frequency',
    number: 3,
    group: 'nutrition',
    prompt:
      'Seberapa sering Anda mengonsumsi buah/sayur sumber vitamin C seperti jeruk, jambu biji, tomat, atau pepaya?',
    type: 'single_choice',
    options: ['Tidak pernah', 'Jarang', 'Kadang-kadang', 'Sering'],
    required: true,
  },
  {
    id: 'q04_skip_meals',
    number: 4,
    group: 'nutrition',
    prompt: 'Apakah Anda sering melewatkan waktu makan atau sarapan?',
    type: 'single_choice',
    options: ['Tidak pernah', 'Jarang', 'Kadang-kadang', 'Sering'],
    required: true,
  },
  {
    id: 'q05_weight_diet',
    number: 5,
    group: 'nutrition',
    prompt:
      'Apakah Anda sedang menjalani diet atau membatasi jenis/jumlah makanan untuk menurunkan berat badan?',
    type: 'single_choice',
    options: ['Tidak', 'Ya, kadang-kadang', 'Ya, rutin'],
    required: true,
  },
  {
    id: 'q06_tea_coffee_near_meals',
    number: 6,
    group: 'nutrition',
    prompt:
      'Seberapa sering Anda minum teh atau kopi bersamaan atau segera setelah makan?',
    type: 'single_choice',
    options: ['Tidak pernah', 'Jarang', 'Kadang-kadang', 'Sering'],
    required: true,
  },
  {
    id: 'q07_received_ttd',
    number: 7,
    group: 'ttd',
    prompt:
      'Apakah Anda pernah menerima atau mendapatkan Tablet Tambah Darah (TTD)?',
    type: 'single_choice',
    options: ['Ya', 'Tidak', 'Tidak ingat'],
    required: true,
  },
  {
    id: 'q08_ttd_schedule_adherence',
    number: 8,
    group: 'ttd',
    prompt:
      'Jika pernah menerima TTD, apakah Anda mengonsumsinya sesuai jadwal program atau arahan tenaga kesehatan?',
    type: 'single_choice',
    options: [
      'Selalu',
      'Sering',
      'Kadang-kadang',
      'Tidak pernah',
      'Tidak berlaku',
    ],
    required: true,
  },
  {
    id: 'q09_ttd_non_adherence_reason',
    number: 9,
    group: 'ttd',
    prompt: 'Jika tidak rutin, apa alasan Anda tidak mengonsumsi TTD?',
    type: 'single_choice',
    options: [
      'Lupa',
      'Tidak mendapat TTD',
      'Khawatir efek samping',
      'Tidak suka',
      'Tidak merasa perlu',
      'Alasan lain',
      'Tidak berlaku',
    ],
    required: true,
  },
  {
    id: 'q10_knows_hb',
    number: 10,
    group: 'knowledge',
    prompt:
      'Apakah Anda mengetahui bahwa anemia berkaitan dengan kadar hemoglobin (Hb) yang rendah?',
    type: 'single_choice',
    options: ['Ya', 'Tidak', 'Tidak yakin'],
    required: true,
  },
  {
    id: 'q11_knows_menstruation_risk',
    number: 11,
    group: 'knowledge',
    prompt:
      'Apakah Anda mengetahui bahwa menstruasi dengan perdarahan banyak atau lama dapat meningkatkan risiko kekurangan zat besi?',
    type: 'single_choice',
    options: ['Ya', 'Tidak', 'Tidak yakin'],
    required: true,
  },
  {
    id: 'q12_knows_vitamin_c_absorption',
    number: 12,
    group: 'knowledge',
    prompt:
      'Apakah Anda mengetahui bahwa vitamin C dapat membantu penyerapan zat besi dari makanan?',
    type: 'single_choice',
    options: ['Ya', 'Tidak', 'Tidak yakin'],
    required: true,
  },
  {
    id: 'q13_menarche_age',
    number: 13,
    group: 'menstruation',
    prompt: 'Pada usia berapa Anda pertama kali mengalami menstruasi?',
    type: 'age_years',
    options: [SCREENING_V2_AGE_OPTION_NOT_YET],
    required: true,
  },
  {
    id: 'q14_cycle_regularity',
    number: 14,
    group: 'menstruation',
    prompt: 'Apakah siklus menstruasi Anda biasanya teratur?',
    type: 'single_choice',
    options: ['Teratur', 'Tidak teratur', 'Tidak tahu'],
    required: true,
  },
  {
    id: 'q15_menstruation_duration',
    number: 15,
    group: 'menstruation',
    prompt: 'Biasanya berapa lama menstruasi Anda berlangsung?',
    type: 'single_choice',
    options: ['1–2 hari', '3–5 hari', '6–7 hari', 'Lebih dari 7 hari'],
    required: true,
  },
  {
    id: 'q16_menstrual_flow_amount',
    number: 16,
    group: 'menstruation',
    prompt:
      'Menurut Anda, bagaimana jumlah darah menstruasi yang keluar?',
    type: 'single_choice',
    options: ['Sedikit', 'Sedang', 'Banyak', 'Sangat banyak', 'Sulit menilai'],
    required: true,
  },
  {
    id: 'q17_heavy_menstrual_practical',
    number: 17,
    group: 'menstruation',
    prompt:
      'Apakah Anda pernah harus mengganti pembalut setiap 1–2 jam, mengalami kebocoran, atau keluar gumpalan darah besar?',
    type: 'single_choice',
    options: ['Tidak pernah', 'Kadang-kadang', 'Sering', SCREENING_V2_NO_ANSWER],
    required: true,
  },
  {
    id: 'q18_menstrual_complaints',
    number: 18,
    group: 'menstruation',
    prompt:
      'Apakah menstruasi disertai keluhan yang mengganggu aktivitas, seperti nyeri berat, pusing, atau lemas?',
    type: 'single_choice',
    options: ['Tidak', 'Ya, ringan', 'Ya, sedang', 'Ya, berat'],
    required: true,
  },
  {
    id: 'q19_strict_diet_history',
    number: 19,
    group: 'lifestyle',
    prompt:
      'Apakah Anda pernah melakukan diet ketat atau menghindari kelompok makanan tertentu dalam waktu lama?',
    type: 'single_choice',
    options: ['Tidak pernah', 'Pernah, tetapi sudah tidak', 'Ya, masih'],
    required: true,
  },
  {
    id: 'q20_nonfood_chewing',
    number: 20,
    group: 'lifestyle',
    prompt:
      'Apakah Anda memiliki kebiasaan mengunyah benda bukan makanan, misalnya es secara berlebihan, tanah, atau kertas?',
    type: 'single_choice',
    options: ['Tidak', 'Ya', SCREENING_V2_NO_ANSWER],
    required: true,
  },
  {
    id: 'q21_blood_donation',
    number: 21,
    group: 'lifestyle',
    prompt: 'Apakah Anda pernah mendonorkan darah?',
    type: 'single_choice',
    options: ['Tidak pernah', 'Pernah satu kali', 'Pernah lebih dari satu kali'],
    required: true,
  },
  {
    id: 'q22_chronic_infection',
    number: 22,
    group: 'medical_history',
    prompt:
      'Apakah saat ini Anda sedang mengalami penyakit atau infeksi yang berlangsung lama atau sering kambuh?',
    type: 'single_choice',
    options: ['Tidak', 'Ya', 'Tidak tahu'],
    required: true,
  },
  {
    id: 'q23_diagnosed_anemia_blood',
    number: 23,
    group: 'medical_history',
    prompt:
      'Apakah Anda pernah didiagnosis anemia, talasemia, atau kelainan darah lainnya oleh tenaga kesehatan?',
    type: 'single_choice',
    options: [
      'Tidak pernah',
      'Anemia',
      'Talasemia atau kelainan darah lain',
      'Tidak tahu',
    ],
    required: true,
  },
  {
    id: 'q24_family_thalassemia',
    number: 24,
    group: 'medical_history',
    prompt:
      'Apakah ada anggota keluarga dekat yang memiliki riwayat talasemia atau kelainan darah bawaan?',
    type: 'single_choice',
    options: ['Tidak', 'Ya', 'Tidak tahu'],
    required: true,
  },
  {
    id: 'q25_nongynecologic_bleeding',
    number: 25,
    group: 'medical_history',
    prompt:
      'Apakah Anda memiliki riwayat perdarahan selain menstruasi, misalnya mimisan berulang atau perdarahan saluran cerna yang pernah diperiksa?',
    type: 'single_choice',
    options: ['Tidak', 'Ya', 'Tidak tahu', SCREENING_V2_NO_ANSWER],
    required: true,
  },
  {
    id: 'q26_fatigue_weeks',
    number: 26,
    group: 'symptoms',
    prompt:
      'Dalam beberapa minggu terakhir, apakah Anda mudah lelah, lemas, lesu, atau merasa tidak bertenaga?',
    type: 'single_choice',
    options: ['Tidak pernah', 'Kadang-kadang', 'Sering', 'Hampir setiap hari'],
    required: true,
  },
  {
    id: 'q27_dizziness_headache',
    number: 27,
    group: 'symptoms',
    prompt: 'Apakah Anda sering merasa pusing atau sakit kepala?',
    type: 'single_choice',
    options: ['Tidak pernah', 'Kadang-kadang', 'Sering', 'Hampir setiap hari'],
    required: true,
  },
  {
    id: 'q28_sleepy_concentration',
    number: 28,
    group: 'symptoms',
    prompt:
      'Apakah Anda mudah mengantuk atau sulit berkonsentrasi saat belajar/beraktivitas?',
    type: 'single_choice',
    options: ['Tidak pernah', 'Kadang-kadang', 'Sering', 'Hampir setiap hari'],
    required: true,
  },
  {
    id: 'q29_palpitations_dyspnea',
    number: 29,
    group: 'symptoms',
    prompt:
      'Apakah Anda merasa jantung berdebar atau sesak ketika melakukan aktivitas yang biasanya ringan?',
    type: 'single_choice',
    options: ['Tidak pernah', 'Kadang-kadang', 'Sering', 'Hampir setiap hari'],
    required: true,
  },
  {
    id: 'q30_observed_pallor',
    number: 30,
    group: 'symptoms',
    prompt:
      'Apakah Anda atau orang terdekat pernah memperhatikan wajah, bibir, bagian dalam kelopak mata, atau telapak tangan tampak lebih pucat dari biasanya?',
    type: 'single_choice',
    options: ['Tidak', 'Ya', 'Tidak yakin'],
    required: true,
  },
]

export const SCREENING_V2_QUESTION_BY_ID: ReadonlyMap<string, ScreeningV2Question> =
  new Map(SCREENING_V2_QUESTIONS.map((question) => [question.id, question]))

export const SCREENING_V2_QUESTION_BY_NUMBER: ReadonlyMap<
  number,
  ScreeningV2Question
> = new Map(SCREENING_V2_QUESTIONS.map((question) => [question.number, question]))

export function groupForQuestion(
  number: number,
): ScreeningV2Group | undefined {
  return SCREENING_V2_GROUPS.find((group) =>
    group.questionNumbers.includes(number),
  )
}