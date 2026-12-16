import type {
  EducationArticle,
  EducationCategory,
  EducationReference,
  EducationReferenceId,
} from './types'

export const educationCategories: EducationCategory[] = [
  { id: 'dasar', label: 'Dasar' },
  { id: 'gizi', label: 'Gizi' },
  { id: 'siklus', label: 'Siklus & Menstruasi' },
  { id: 'ttd', label: 'TTD' },
]

export const educationReferences: Record<
  EducationReferenceId,
  EducationReference
> = {
  'who-anaemia': {
    title: 'Anaemia',
    publisher: 'World Health Organization (WHO)',
    date: '10 Februari 2025',
    url: 'https://www.who.int/news-room/fact-sheets/detail/anaemia',
    accessed: '15 Desember 2026',
  },
  'who-menstrual-health': {
    title: 'Menstrual health',
    publisher: 'World Health Organization (WHO)',
    date: '18 Juni 2026',
    url: 'https://www.who.int/news-room/fact-sheets/detail/menstrual-health',
    accessed: '15 Desember 2026',
  },
  'kemkes-isi-piringku': {
    title: 'Isi Piringku, Panduan Kebutuhan Gizi Seimbang Harian',
    publisher: 'Kementerian Kesehatan Republik Indonesia',
    date: '28 Juni 2024',
    url: 'https://ayosehat.kemkes.go.id/isi-piringku-kebutuhan-gizi-harian-seimbang',
    accessed: '15 Desember 2026',
  },
  'kemkes-aksi-bergizi': {
    title: 'Aksi Bergizi: Gerakan Sehat untuk Remaja Masa Kini',
    publisher: 'Kementerian Kesehatan Republik Indonesia',
    date: '10 Oktober 2022',
    url: 'https://kemkes.go.id/id/aksi-bergizi--gerakan-sehat-untuk-remaja-masa-kini',
    accessed: '15 Desember 2026',
  },
  'kemkes-buku-saku-anemia': {
    title: 'Buku Saku Pencegahan Anemia pada Ibu Hamil dan Remaja Putri',
    publisher: 'Kementerian Kesehatan Republik Indonesia',
    date: '2023',
    url: 'https://ayosehat.kemkes.go.id/download/hpfr/197ed157db03c65a4d1be68182613638.pdf',
    accessed: '15 Desember 2026',
  },
  'unicef-mkm-guru': {
    title: 'Panduan Manajemen Kebersihan Menstruasi bagi Guru dan Orang Tua',
    publisher: 'UNICEF Indonesia',
    date: '2017',
    url: 'https://www.unicef.org/indonesia/sites/unicef.org.indonesia/files/2019-05/MHM%20Guidance%20for%20Teacher%20and%20Parents-PMRC-Recommendation.pdf',
    accessed: '15 Desember 2026',
  },
  'unicef-mkm-remaja': {
    title: 'Manajemen Kebersihan Menstruasi (MKM) dan Pencegahan Perkawinan Anak',
    publisher: 'UNICEF Indonesia',
    date: '2020',
    url: 'https://www.unicef.org/indonesia/id/media/9496/file/MKM%20dan%20Pencegahan%20Perkawinan%20Anak.pdf',
    accessed: '15 Desember 2026',
  },
  'kemkes-anemia-remaja': {
    title: 'Faktor yang Mempengaruhi Status Anemia Remaja, Apa Saja?',
    publisher: 'Direktorat Jenderal Kesehatan Lanjutan, Kementerian Kesehatan RI',
    date: '31 Januari 2024',
    url: 'https://keslan.kemkes.go.id/view_artikel/3149/faktor-yang-mempengaruhi-status-anemia-remaja-apa-saja',
    accessed: '15 Desember 2026',
  },
}

export const educationArticles: EducationArticle[] = [
  {
    slug: 'mengenal-anemia',
    title: 'Mengenal Anemia: Kenapa Tubuh Bisa Mudah Lelah?',
    summary:
      'Anemia bukan sekadar rasa lelah. Kenali apa yang terjadi pada darah, mengapa remaja putri perlu memperhatikan zat besi, dan kapan sebaiknya memeriksakan diri.',
    category: 'dasar',
    illustration: 'anemia',
    updatedAt: '15 Desember 2026',
    referenceIds: ['who-anaemia', 'kemkes-anemia-remaja', 'kemkes-buku-saku-anemia'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Anemia adalah kondisi ketika jumlah sel darah merah atau kadar hemoglobin (Hb) di dalamnya lebih rendah dari normal. Hemoglobin berperan membawa oksigen ke seluruh tubuh. Jika kadarnya rendah, tubuh bisa terasa lemas, mudah lelah, atau sulit berkonsentrasi.',
      },
      {
        type: 'heading',
        text: 'Kenapa remaja putri perlu memperhatikan?',
      },
      {
        type: 'paragraph',
        text: 'Masa remaja adalah masa pertumbuhan cepat. Tubuh membutuhkan lebih banyak zat besi untuk membentuk sel darah merah. Remaja putri juga kehilangan darah setiap bulan saat menstruasi. Jika asupan zat besi tidak cukup, cadangan zat besi di tubuh bisa menurun.',
      },
      {
        type: 'paragraph',
        text: 'Kebiasaan seperti melewatkan sarapan, makan tidak teratur, atau membatasi makanan secara berlebihan juga membuat kebutuhan gizi lebih sulit terpenuhi. Pola makan yang tidak seimbang dapat meningkatkan risiko anemia pada remaja putri.',
      },
      {
        type: 'heading',
        text: 'Tanda yang bisa muncul',
      },
      {
        type: 'paragraph',
        text: 'Keluhan anemia sering tidak khas dan bisa mirip dengan kondisi lain. Tanda yang mungkin muncul antara lain:',
      },
      {
        type: 'list',
        items: [
          'Mudah lelah atau merasa lemas',
          'Pusing, berkunang-kunang, atau sakit kepala',
          'Tangan dan kaki terasa dingin',
          'Sesak napas saat beraktivitas',
          'Sulit berkonsentrasi saat belajar',
          'Kulit, bibir, atau bagian dalam kelopak mata tampak pucat pada kasus yang lebih berat',
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Lelah belum tentu anemia',
        text: 'Kurang tidur, stres, infeksi, dan kondisi lain juga bisa membuat tubuh lelah. Hanya pemeriksaan oleh tenaga kesehatan yang dapat memastikan penyebabnya. Jangan mendiagnosis diri sendiri dari gejala saja.',
      },
      {
        type: 'heading',
        text: 'Penyebabnya bisa bermacam-macam',
      },
      {
        type: 'paragraph',
        text: 'Kekurangan zat besi adalah penyebab anemia yang paling umum, tetapi bukan satu-satunya. Anemia juga dapat berkaitan dengan kekurangan vitamin lain, infeksi, kondisi genetik seperti talasemia, penyakit kronis, atau perdarahan. Karena itu, anemia perlu dipahami sebagai tanda yang perlu dicari penyebabnya, bukan hanya keluhan yang diatasi sendiri.',
      },
      {
        type: 'heading',
        text: 'Apa yang bisa dilakukan?',
      },
      {
        type: 'list',
        items: [
          'Makan beragam makanan, termasuk sumber zat besi hewani dan nabati.',
          'Gabungkan sumber zat besi nabati dengan makanan kaya vitamin C, seperti jambu, jeruk, atau tomat.',
          'Ikuti program Tablet Tambah Darah (TTD) sesuai arahan sekolah atau tenaga kesehatan.',
          'Cukup istirahat dan tetap aktif bergerak sesuai kemampuan.',
          'Hindari diet ketat atau melewatkan makan tanpa pendampingan tenaga kesehatan.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Jika keluhan berlanjut, mengganggu kegiatan sekolah, atau kamu mengalami perdarahan haid yang sangat banyak, bicarakan dengan orang tua, guru, atau tenaga kesehatan. Pemeriksaan Hb membantu memastikan apakah kamu anemia; penyebabnya perlu dinilai oleh tenaga kesehatan.',
      },
      {
        type: 'callout',
        tone: 'info',
        title: 'SIRANI tidak mendiagnosis anemia',
        text: 'Skrining SIRANI hanya merangkum faktor yang perlu diperhatikan. Hasilnya bukan diagnosis dan tidak menggantikan pemeriksaan Hb atau konsultasi dengan tenaga kesehatan.',
      },
      {
        type: 'faq',
        items: [
          {
            question: 'Apakah merasa lelah berarti saya anemia?',
            answer:
              'Belum tentu. Lelah bisa disebabkan oleh banyak hal. Jika keluhan menetap atau mengganggu aktivitas, periksakan diri ke tenaga kesehatan.',
          },
          {
            question: 'Apakah anemia bisa dicegah?',
            answer:
              'Sebagian faktor risiko, seperti asupan zat besi yang kurang, bisa diperbaiki melalui pola makan dan program pencegahan. Namun penyebab anemia perlu dinilai oleh tenaga kesehatan.',
          },
          {
            question: 'Apakah SIRANI bisa memberi diagnosis?',
            answer:
              'Tidak. SIRANI adalah alat edukasi dan skrining awal faktor risiko, bukan alat diagnosis atau pengganti pemeriksaan medis.',
          },
        ],
      },
    ],
  },
  {
    slug: 'makanan-sumber-zat-besi',
    title: 'Makanan Sumber Zat Besi dan Cara Membantu Penyerapannya',
    summary:
      'Zat besi dari makanan membantu tubuh membentuk hemoglobin. Kenali sumbernya, cara menggabungkannya, dan kebiasaan yang bisa menghambat penyerapan.',
    category: 'gizi',
    illustration: 'iron',
    updatedAt: '15 Desember 2026',
    referenceIds: ['kemkes-buku-saku-anemia', 'kemkes-isi-piringku', 'kemkes-anemia-remaja'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Zat besi adalah mineral yang dibutuhkan tubuh untuk membentuk hemoglobin, bagian darah yang mengangkut oksigen. Kebutuhan zat besi meningkat pada masa pertumbuhan dan saat remaja putri mengalami menstruasi. Salah satu cara memenuhinya adalah melalui makanan sehari-hari.',
      },
      {
        type: 'heading',
        text: 'Dua jenis zat besi',
      },
      {
        type: 'paragraph',
        text: 'Zat besi heme berasal dari pangan hewani dan lebih mudah diserap tubuh. Zat besi non-heme berasal dari pangan nabati. Penyerapan non-heme tidak sebaik heme, tetapi tetap penting, terutama jika dikombinasikan dengan makanan yang tepat.',
      },
      {
        type: 'list',
        items: [
          'Sumber heme: hati, daging merah, ayam, ikan, telur, dan makanan laut yang dimasak matang.',
          'Sumber non-heme: tempe, tahu, oncom, kacang-kacangan, bayam, kangkung, dan sayuran hijau tua lainnya.',
          'Makanan yang diperkaya zat besi, seperti beberapa produk tepung atau sereal, juga dapat membantu. Periksa label kemasannya.',
        ],
      },
      {
        type: 'callout',
        tone: 'info',
        title: 'Tidak harus mahal',
        text: 'Tempe, tahu, kacang hijau, ikan, telur, dan sayur hijau adalah pilihan lokal yang dapat membantu memenuhi kebutuhan zat besi. Variasi makanan lebih penting daripada satu jenis makanan yang mahal.',
      },
      {
        type: 'heading',
        text: 'Trik membantu penyerapan',
      },
      {
        type: 'paragraph',
        text: 'Vitamin C membantu tubuh menyerap zat besi non-heme. Cobalah menyantap buah atau sayur kaya vitamin C bersama makanan sumber zat besi, misalnya jambu, jeruk, tomat, pepaya, nanas, atau mangga.',
      },
      {
        type: 'list',
        items: [
          'Nasi, ikan, tumis kangkung, dan potongan jeruk.',
          'Tempe bacem, sayur bayam, dan jambu biji.',
          'Bubur kacang hijau dengan pepaya.',
          'Telur, sayur, dan tomat sebagai pendamping.',
        ],
      },
      {
        type: 'heading',
        text: 'Kebiasaan yang bisa menghambat',
      },
      {
        type: 'paragraph',
        text: 'Teh dan kopi mengandung senyawa yang dapat mengikat zat besi dan mengurangi penyerapannya. Kalsium dalam susu juga dapat bersaing dengan zat besi. Ini bukan berarti kamu harus menghindarinya sama sekali, tetapi sebaiknya jangan menjadikannya minuman utama saat menyantap makanan kaya zat besi. Beri jarak, dan utamakan air putih saat makan.',
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Jangan menambah suplemen sendiri',
        text: 'Zat besi yang berlebihan juga tidak baik untuk tubuh. Suplemen zat besi, termasuk TTD, digunakan sesuai arahan program atau tenaga kesehatan, bukan berdasarkan perkiraan sendiri.',
      },
      {
        type: 'heading',
        text: 'Mulai dari piringmu',
      },
      {
        type: 'list',
        items: [
          'Isi setengah piring dengan sayur dan buah, setengah lainnya dengan makanan pokok dan lauk.',
          'Sertakan sumber protein hewani atau nabati setiap kali makan.',
          'Tambahkan buah kaya vitamin C sebagai pencuci mulut.',
          'Batasi teh dan kopi tepat sebelum atau sesudah makan besar.',
          'Sarapan sebelum berangkat sekolah agar tubuh punya energi dan kesempatan memenuhi gizi.',
        ],
      },
      {
        type: 'faq',
        items: [
          {
            question: 'Apakah hanya bayam yang bisa mencegah anemia?',
            answer:
              'Tidak. Tidak ada satu makanan yang cukup untuk semua kebutuhan. Variasi sumber zat besi hewani dan nabati lebih dianjurkan.',
          },
          {
            question: 'Apakah teh harus dihentikan?',
            answer:
              'Tidak harus berhenti. Cukup hindari meminumnya bersamaan dengan makanan kaya zat besi, dan beri jarak waktu.',
          },
          {
            question: 'Apakah hati boleh dimakan setiap hari?',
            answer:
              'Hati adalah sumber zat besi yang baik, tetapi menu sebaiknya bervariasi. Ikuti pola makan bergizi seimbang dan tanyakan porsi yang sesuai bila kamu memiliki kondisi khusus.',
          },
        ],
      },
    ],
  },
  {
    slug: 'gizi-seimbang-remaja',
    title: 'Gizi Seimbang untuk Remaja Putri',
    summary:
      'Gizi seimbang bukan berarti mahal atau rumit. Kenali Isi Piringku, pentingnya sarapan, dan cara memilih camilan yang mendukung pertumbuhan.',
    category: 'gizi',
    illustration: 'plate',
    updatedAt: '15 Desember 2026',
    referenceIds: ['kemkes-isi-piringku', 'kemkes-buku-saku-anemia', 'kemkes-aksi-bergizi'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Masa remaja adalah periode pertumbuhan dan perkembangan yang pesat. Tubuh membutuhkan energi, protein, vitamin, dan mineral dalam jumlah yang cukup. Karena tidak ada satu makanan yang mengandung semuanya, kebutuhan itu dipenuhi dari makanan yang beragam.',
      },
      {
        type: 'heading',
        text: 'Mengenal Isi Piringku',
      },
      {
        type: 'paragraph',
        text: 'Kementerian Kesehatan memperkenalkan panduan Isi Piringku untuk menggambarkan porsi makanan seimbang dalam satu kali makan. Setengah piring diisi sayur dan buah, sedangkan setengah lainnya diisi makanan pokok dan lauk pauk.',
      },
      {
        type: 'list',
        items: [
          'Makanan pokok: nasi, jagung, ubi, singkong, kentang, atau gandum dan olahannya.',
          'Lauk pauk: sumber protein hewani seperti ikan, telur, ayam, daging, atau nabati seperti tempe, tahu, dan kacang-kacangan.',
          'Sayur: pilih beragam warna dan jenis, misalnya bayam, kangkung, wortel, atau brokoli.',
          'Buah: jambu, jeruk, pepaya, pisang, atau buah lokal lain yang sedang musim.',
        ],
      },
      {
        type: 'callout',
        tone: 'info',
        title: 'Tidak setiap makan harus sempurna',
        text: 'Panduan Isi Piringku membantu melihat pola secara keseluruhan. Jika satu waktu makan belum seimbang, perbaiki pada waktu makan berikutnya, bukan dengan melewatkan makan.',
      },
      {
        type: 'heading',
        text: 'Empat pilar gizi seimbang',
      },
      {
        type: 'list',
        items: [
          'Makan aneka ragam makanan dalam jumlah cukup.',
          'Biasakan aktivitas fisik dan jaga berat badan sesuai pertumbuhan.',
          'Terapkan perilaku hidup bersih, termasuk cuci tangan dengan sabun.',
          'Pantau berat badan secara teratur, tanpa obsesi terhadap angka tertentu.',
        ],
      },
      {
        type: 'heading',
        text: 'Kebiasaan kecil yang membantu',
      },
      {
        type: 'list',
        items: [
          'Sarapan sebelum beraktivitas.',
          'Minum air putih yang cukup, bukan minuman manis sebagai pengganti.',
          'Batasi makanan asin, manis, dan berlemak.',
          'Baca label kemasan untuk mengenali kandungan gula, garam, dan lemak.',
          'Makan sayur dan buah setiap hari.',
          'Jangan melewatkan makan utama, terutama saat sedang menstruasi.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Diet ketat untuk menurunkan berat badan dengan cepat dapat membuat asupan zat besi, protein, dan vitamin berkurang. Padahal tubuh masih bertumbuh. Jika kamu merasa perlu mengatur berat badan, lakukan dengan pendampingan tenaga kesehatan, bukan dengan membatasi makan secara berlebihan.',
      },
      {
        type: 'heading',
        text: 'Contoh menu sehari',
      },
      {
        type: 'list',
        items: [
          'Pagi: nasi atau roti, telur, sayur, dan buah.',
          'Siang: nasi, ikan atau tempe, tumis sayur, dan jeruk.',
          'Selingan: pisang, kacang rebus, atau bubur kacang hijau.',
          'Malam: nasi, lauk protein, sayur, dan buah.',
        ],
      },
      {
        type: 'faq',
        items: [
          {
            question: 'Apakah makanan bergizi harus mahal?',
            answer:
              'Tidak. Bahan lokal seperti tempe, tahu, telur, ikan, kacang-kacangan, dan sayur hijau dapat menjadi bagian dari menu bergizi seimbang.',
          },
          {
            question: 'Apakah boleh makan camilan?',
            answer:
              'Boleh, sebagai selingan. Pilih camilan yang mengenyangkan dan bergizi, seperti buah atau kacang, dan batasi camilan tinggi gula, garam, serta lemak.',
          },
          {
            question: 'Apakah melewatkan sarapan membantu menurunkan berat badan?',
            answer:
              'Tidak dianjurkan. Sarapan membantu memenuhi kebutuhan energi dan gizi harian. Melewatkan makan bisa membuat kamu lebih mudah lemas dan sulit berkonsentrasi.',
          },
        ],
      },
    ],
  },
  {
    slug: 'menstruasi-kesehatan-remaja',
    title: 'Menstruasi dan Kesehatan Remaja',
    summary:
      'Menstruasi adalah proses alami. Pahami siklusnya, cara menjaga kebersihan, dan tanda yang perlu diperiksakan ke tenaga kesehatan.',
    category: 'siklus',
    illustration: 'cycle',
    updatedAt: '15 Desember 2026',
    referenceIds: ['who-menstrual-health', 'unicef-mkm-guru', 'unicef-mkm-remaja', 'who-anaemia'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Menstruasi adalah proses alami yang dialami perempuan dan sebagian orang dengan organ reproduksi perempuan. Menstruasi pertama umumnya terjadi pada usia 10–15 tahun. Siklus menstruasi biasanya berlangsung sekitar 21–35 hari, dengan perdarahan selama 2–7 hari.',
      },
      {
        type: 'heading',
        text: 'Apa yang terjadi saat menstruasi?',
      },
      {
        type: 'paragraph',
        text: 'Setiap bulan, hormon mempersiapkan lapisan rahim untuk kemungkinan kehamilan. Jika tidak terjadi kehamilan, lapisan tersebut meluruh dan keluar melalui vagina sebagai darah dan jaringan. Menstruasi bukan penyakit dan bukan tanda tubuh kotor.',
      },
      {
        type: 'heading',
        text: 'Keluhan yang umum',
      },
      {
        type: 'paragraph',
        text: 'Kram perut, perubahan suasana hati, sakit kepala, dan perut terasa kembung adalah keluhan yang sering dialami. Banyak orang tetap dapat menjalani kegiatan sehari-hari. Nyeri haid dialami oleh lebih dari dua dari tiga perempuan dan remaja, dan pada sebagian orang nyerinya bisa sangat mengganggu.',
      },
      {
        type: 'heading',
        text: 'Menjaga kebersihan saat menstruasi',
      },
      {
        type: 'list',
        items: [
          'Gunakan pembalut yang bersih dan kering.',
          'Ganti pembalut setiap 3–4 jam, atau lebih sering jika darah keluar banyak.',
          'Cuci tangan dengan sabun dan air mengalir sebelum dan sesudah mengganti pembalut.',
          'Bersihkan area kewanitaan dengan air bersih, dari arah depan ke belakang.',
          'Bungkus pembalut bekas dan buang ke tempat sampah. Jangan membuangnya ke kloset.',
          'Bawa pembalut cadangan saat ke sekolah atau bepergian.',
        ],
      },
      {
        type: 'callout',
        tone: 'info',
        title: 'Tidak perlu malu',
        text: 'Menstruasi dialami oleh banyak remaja. Jika kamu merasa bingung atau cemas, bicarakan dengan orang tua, guru perempuan, kakak, atau tenaga kesehatan yang kamu percaya.',
      },
      {
        type: 'heading',
        text: 'Zat besi dan menstruasi',
      },
      {
        type: 'paragraph',
        text: 'Darah yang keluar saat menstruasi mengandung zat besi. Jika perdarahan sangat banyak atau berlangsung lama, cadangan zat besi bisa menurun dan risiko anemia meningkat. Karena itu, makanan kaya zat besi dan vitamin C tetap penting selama menstruasi. Program TTD juga membantu memenuhi kebutuhan zat besi sesuai arahan.',
      },
      {
        type: 'heading',
        text: 'Kapan mencari bantuan?',
      },
      {
        type: 'list',
        items: [
          'Perdarahan sangat banyak atau berlangsung jauh lebih lama dari biasanya.',
          'Nyeri hebat yang tidak membaik atau sampai mengganggu sekolah.',
          'Pusing berat, pingsan, atau lemas yang tidak biasa.',
          'Menstruasi tidak muncul dalam waktu lama, atau siklus sangat tidak teratur.',
          'Keluhan lain yang membuat kamu khawatir.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Jangan ragu memeriksakan diri. Tenaga kesehatan dapat menilai penyebab keluhan dan memberi penanganan yang sesuai. Jangan mengandalkan obat atau suplemen tanpa arahan.',
      },
      {
        type: 'heading',
        text: 'Mitos yang perlu diluruskan',
      },
      {
        type: 'list',
        items: [
          'Menstruasi bukan penyakit dan bukan tanda tubuh kotor.',
          'Banyak remaja tetap bisa berolahraga dan bersekolah saat menstruasi. Sesuaikan dengan kenyamanan tubuh.',
          'Nyeri haid tidak harus ditahan diam-diam. Jika berat, cari bantuan.',
          'Pembalut bekas harus dibungkus dan dibuang ke tempat sampah, bukan ke kloset.',
        ],
      },
      {
        type: 'faq',
        items: [
          {
            question: 'Apakah boleh berolahraga saat menstruasi?',
            answer:
              'Banyak orang tetap bisa berolahraga. Aktivitas ringan seperti jalan kaki atau peregangan dapat membantu mengurangi ketidaknyamanan. Sesuaikan dengan kondisi tubuhmu.',
          },
          {
            question: 'Apakah siklus harus selalu 28 hari?',
            answer:
              'Tidak. Siklus yang dianggap umum berkisar 21–35 hari. Siklus bisa bervariasi, terutama pada tahun-tahun awal setelah menstruasi pertama. Jika sangat tidak teratur atau berhenti, tanyakan pada tenaga kesehatan.',
          },
          {
            question: 'Apakah darah menstruasi itu kotor?',
            answer:
              'Tidak. Darah menstruasi adalah bagian dari proses alami tubuh. Yang penting adalah menjaga kebersihan dengan mengganti pembalut secara teratur dan mencuci tangan.',
          },
        ],
      },
    ],
  },
  {
    slug: 'tablet-tambah-darah',
    title: 'Tablet Tambah Darah (TTD): Fungsi dan Cara Memakainya dengan Aman',
    summary:
      'TTD adalah suplemen zat besi dan asam folat untuk membantu mencegah anemia pada remaja putri. Kenali fungsi, jadwal program, dan cara memakainya dengan aman.',
    category: 'ttd',
    illustration: 'ttd',
    updatedAt: '15 Desember 2026',
    referenceIds: ['kemkes-aksi-bergizi', 'kemkes-buku-saku-anemia', 'kemkes-isi-piringku'],
    blocks: [
      {
        type: 'paragraph',
        text: 'Tablet Tambah Darah (TTD) adalah suplemen yang mengandung zat besi dan asam folat. Di Indonesia, TTD diberikan sebagai bagian dari upaya pencegahan anemia pada remaja putri, biasanya melalui sekolah, puskesmas, atau posyandu remaja.',
      },
      {
        type: 'heading',
        text: 'Apa kandungannya?',
      },
      {
        type: 'paragraph',
        text: 'TTD untuk program remaja umumnya mengandung zat besi setara 60 mg besi elemental dan 400 mcg asam folat. Zat besi membantu pembentukan hemoglobin, sedangkan asam folat berperan dalam pembentukan sel darah. TTD adalah suplemen pencegahan, bukan pengganti makanan bergizi seimbang.',
      },
      {
        type: 'heading',
        text: 'Siapa yang dianjurkan?',
      },
      {
        type: 'paragraph',
        text: 'Program pencegahan TTD menyasar remaja putri usia 12–18 tahun, dengan anjuran satu tablet setiap minggu selama satu tahun. Pemberian dapat dilakukan di sekolah melalui Usaha Kesehatan Sekolah (UKS) atau di luar sekolah melalui posyandu remaja dan fasilitas kesehatan.',
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Ikuti jadwal, jangan menambah dosis sendiri',
        text: 'Jika kamu sudah didiagnosis anemia atau memiliki kondisi kesehatan lain, penanganan harus mengikuti arahan tenaga kesehatan. Informasi di sini adalah edukasi umum untuk pencegahan, bukan resep pribadi.',
      },
      {
        type: 'heading',
        text: 'Cara memakai dengan aman',
      },
      {
        type: 'list',
        items: [
          'Minum sesuai jadwal yang diberikan sekolah atau tenaga kesehatan.',
          'Telan tablet dengan air putih.',
          'Kamu bisa menyantap buah kaya vitamin C bersamaan atau setelahnya untuk membantu penyerapan zat besi.',
          'Hindari meminumnya bersamaan dengan teh, kopi, atau susu karena dapat mengganggu penyerapan zat besi.',
          'Simpan tablet di tempat kering, jauh dari jangkauan anak kecil, dan periksa tanggal kedaluwarsanya.',
          'Jika muncul keluhan setelah minum TTD, sampaikan kepada guru, orang tua, atau tenaga kesehatan. Jangan mengubah dosis sendiri.',
        ],
      },
      {
        type: 'heading',
        text: 'Mitos tentang TTD',
      },
      {
        type: 'list',
        items: [
          'TTD bukan pengganti makanan bergizi seimbang. Tetap makan beragam makanan sumber zat besi.',
          'TTD bukan obat untuk semua jenis anemia. Anemia bisa disebabkan oleh berbagai kondisi yang perlu diperiksa.',
          'TTD tidak perlu dikonsumsi lebih banyak agar “lebih cepat sembuh”. Dosis berlebih tidak dianjurkan.',
          'TTD bukan hanya untuk saat merasa lemas. Program pencegahan dijalankan secara rutin sesuai jadwal.',
        ],
      },
      {
        type: 'heading',
        text: 'Jika melewatkan jadwal',
      },
      {
        type: 'paragraph',
        text: 'Jangan menggandakan dosis pada jadwal berikutnya. Lanjutkan jadwal rutin dan tanyakan kepada guru atau tenaga kesehatan jika kamu sering melewatkannya. Kepatuhan dan kebiasaan rutin lebih penting daripada mengejar dosis yang terlewat.',
      },
      {
        type: 'paragraph',
        text: 'TTD bekerja paling baik sebagai bagian dari pola hidup sehat: makan bergizi seimbang, cukup istirahat, aktif bergerak, dan menjaga kebersihan saat menstruasi. Jika kamu ragu apakah TTD sesuai untukmu, tanyakan pada tenaga kesehatan.',
      },
      {
        type: 'faq',
        items: [
          {
            question: 'Apakah TTD harus diminum saat menstruasi?',
            answer:
              'Program TTD remaja putri umumnya dijalankan setiap minggu. Ikuti jadwal yang diberikan sekolah atau tenaga kesehatan. Jangan mengubah jadwal sendiri.',
          },
          {
            question: 'Bolehkah minum TTD dengan teh atau kopi?',
            answer:
              'Sebaiknya tidak bersamaan. Teh dan kopi dapat menghambat penyerapan zat besi. Gunakan air putih, dan beri jarak dengan waktu minum teh atau kopi.',
          },
          {
            question: 'Apakah TTD menggantikan makanan sumber zat besi?',
            answer:
              'Tidak. TTD adalah suplemen pencegahan. Makanan bergizi seimbang tetap dibutuhkan untuk memenuhi kebutuhan energi, protein, vitamin, dan mineral lain.',
          },
        ],
      },
    ],
  },
  {
    slug: 'kapan-harus-ke-nakes',
    title: 'Kapan Harus ke NAKES?',
    summary:
      'NAKES adalah tenaga kesehatan. Kenali kapan keluhan perlu dibicarakan, kapan perlu pemeriksaan lebih lanjut, dan kapan perlu pertolongan segera. Halaman ini edukasi, bukan diagnosis.',
    category: 'dasar',
    illustration: 'anemia',
    updatedAt: '16 Desember 2026',
    referenceIds: [
      'who-anaemia',
      'who-menstrual-health',
      'kemkes-buku-saku-anemia',
      'kemkes-anemia-remaja',
    ],
    blocks: [
      {
        type: 'paragraph',
        text: 'NAKES adalah singkatan dari tenaga kesehatan, misalnya dokter, perawat, bidan, atau petugas kesehatan di puskesmas. Halaman ini membantumu memahami kapan sebaiknya berkonsultasi, kapan perlu pemeriksaan lebih lanjut, dan kapan perlu pertolongan segera. Ini bukan alat diagnosis.',
      },
      {
        type: 'heading',
        text: 'A. Konsultasi dengan tenaga kesehatan',
      },
      {
        type: 'paragraph',
        text: 'Konsultasi bukan berarti kamu pasti sakit. Konsultasi adalah cara aman untuk memeriksa keluhan yang mengganggu dan mendapatkan penjelasan yang tepat.',
      },
      {
        type: 'list',
        items: [
          'Keluhan yang berulang atau mengganggu kegiatan sekolah, tidur, atau aktivitas sehari-hari.',
          'Kelelahan, pusing, atau keluhan lain yang menetap dan tidak membaik dengan istirahat.',
          'Pola menstruasi yang dirasakan tidak biasa, misalnya perdarahan yang menurutmu sangat banyak atau berlangsung lama.',
          'Temuan skrining SIRANI atau hasil Hb yang perlu dibahas lebih lanjut.',
        ],
      },
      {
        type: 'callout',
        tone: 'info',
        title: 'Tidak perlu menunggu berat',
        text: 'Bicarakan keluhan lebih awal dengan orang tua, guru, atau tenaga kesehatan. Semakin cepat dibicarakan, semakin cepat pula kamu mendapat penjelasan yang sesuai.',
      },
      {
        type: 'heading',
        text: 'B. Pemeriksaan lebih lanjut',
      },
      {
        type: 'paragraph',
        text: 'Pemeriksaan Hb adalah salah satu cara tenaga kesehatan menilai apakah kamu anemia. Gejala saja tidak cukup untuk memastikan anemia karena lelah dan pusing juga bisa disebabkan oleh banyak kondisi lain.',
      },
      {
        type: 'list',
        items: [
          'Jika keluhan menetap atau memburuk, tanyakan apakah perlu pemeriksaan Hb.',
          'Jika hasil skrining SIRANI menunjukkan temuan yang perlu diperhatikan, diskusikan langkah berikutnya dengan tenaga kesehatan.',
          'Jika kamu memiliki kondisi khusus atau sedang menjalani pengobatan, tanyakan apakah perlu pemeriksaan tambahan.',
        ],
      },
      {
        type: 'callout',
        tone: 'info',
        title: 'Skrining bukan diagnosis',
        text: 'Hasil skrining SIRANI hanya merangkum faktor risiko. Pemeriksaan dan penilaian tenaga kesehatan tetap diperlukan untuk mengetahui penyebab keluhan.',
      },
      {
        type: 'heading',
        text: 'C. Pertolongan segera',
      },
      {
        type: 'paragraph',
        text: 'Beberapa kondisi memerlukan pertolongan medis segera. WHO menyebut anemia berat dapat menimbulkan gejala serius seperti napas cepat, jantung berdebar cepat, pucat pada selaput lendir, dan pusing saat berdiri.',
      },
      {
        type: 'list',
        items: [
          'Napas terasa sangat berat atau cepat.',
          'Jantung berdebar sangat cepat.',
          'Pucat pada selaput lendir, misalnya di dalam mulut.',
          'Pusing berat saat berdiri.',
          'Perdarahan menstruasi yang sangat banyak atau berlangsung lama.',
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Segera minta bantuan',
        text: 'Jika keluhan di atas muncul atau memburuk dengan cepat, segera minta bantuan orang dewasa dan cari pertolongan tenaga kesehatan. Jangan menunggu sampai keadaan memburuk.',
      },
      {
        type: 'heading',
        text: 'Apa yang perlu disampaikan saat konsultasi?',
      },
      {
        type: 'list',
        items: [
          'Keluhan utama dan sudah berapa lama dirasakan.',
          'Seberapa sering keluhan muncul dan apa yang membuatnya lebih baik atau lebih buruk.',
          'Pola menstruasi terakhir, termasuk lamanya dan seberapa banyak perdarahan.',
          'Obat, suplemen, atau TTD yang sedang diminum.',
          'Riwayat pemeriksaan Hb, jika ada, dan hasil skrining SIRANI.',
          'Pertanyaan atau kekhawatiran yang ingin kamu tanyakan.',
        ],
      },
      {
        type: 'heading',
        text: 'Informasi yang sebaiknya dibawa',
      },
      {
        type: 'list',
        items: [
          'Catatan keluhan dan tanggalnya.',
          'Hasil pemeriksaan atau skrining yang pernah dilakukan, jika ada.',
          'Catatan obat, suplemen, atau TTD yang sedang dikonsumsi.',
          'Buku KIA/KMS remaja atau catatan kesehatan sekolah, jika ada.',
          'Nama dan nomor kontak orang tua, wali, atau orang dewasa tepercaya.',
        ],
      },
      {
        type: 'heading',
        text: 'Mengapa sebaiknya tidak menangani keluhan sendiri?',
      },
      {
        type: 'paragraph',
        text: 'Menebak penyebab keluhan atau mengonsumsi suplemen tanpa arahan dapat menunda penanganan yang tepat. Anemia memiliki banyak penyebab, dan penanganannya bergantung pada penyebab tersebut. Hanya tenaga kesehatan yang dapat menilai kondisimu secara utuh.',
      },
      {
        type: 'heading',
        text: 'Peran orang tua atau orang dewasa tepercaya',
      },
      {
        type: 'paragraph',
        text: 'Orang tua, wali, guru, atau orang dewasa tepercaya dapat membantumu membuat janji dengan tenaga kesehatan, menemanimu saat konsultasi, dan memastikan kamu mengikuti anjuran. Meminta bantuan adalah langkah yang bertanggung jawab, bukan tanda lemah.',
      },
      {
        type: 'callout',
        tone: 'info',
        title: 'Edukasi, bukan pengganti pemeriksaan',
        text: 'Halaman ini bersifat edukatif dan tidak menggantikan pemeriksaan, diagnosis, atau saran medis dari tenaga kesehatan.',
      },
      {
        type: 'faq',
        items: [
          {
            question: 'Apakah harus ke tenaga kesehatan jika hanya merasa lelah?',
            answer:
              'Jika lelah menetap, berulang, atau mengganggu aktivitas, sebaiknya konsultasikan. Tidak perlu menunggu sampai keluhan menjadi berat.',
          },
          {
            question: 'Apakah skrining SIRANI bisa menggantikan pemeriksaan Hb?',
            answer:
              'Tidak. Skrining SIRANI hanya merangkum faktor risiko. Pemeriksaan Hb dan penilaian tenaga kesehatan tetap diperlukan.',
          },
          {
            question: 'Apakah boleh minum TTD sendiri saat merasa lemas?',
            answer:
              'Ikuti program TTD sesuai arahan sekolah atau tenaga kesehatan. Jangan menambah dosis atau mengonsumsi suplemen lain tanpa arahan.',
          },
        ],
      },
    ],
  },
]
