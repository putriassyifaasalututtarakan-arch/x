import { PaperFormState } from "../types";

export interface CoursePreset {
  code: string;
  name: string;
  faculty: string;
  program: string;
  sampleTitle: string;
  samplePrompt: string;
  sampleCase: string;
}

export const UT_COURSE_PRESETS: CoursePreset[] = [
  {
    code: "MKWU4108",
    name: "Bahasa Indonesia",
    faculty: "Fakultas Keguruan dan Ilmu Pendidikan (FKIP)",
    program: "Lintas Program Studi",
    sampleTitle: "Efektivitas Pembelajaran Jarak Jauh terhadap Kemampuan Menulis Akademik Mahasiswa",
    samplePrompt:
      "Analisis hambatan utama mahasiswa pendidikan jarak jauh dalam menyusun karya ilmiah sesuai EYD V dan etika anti-plagiasi, serta tawarkan strategi pendampingan tutor yang realistis.",
    sampleCase: "Pelaksanaan Tutorial Online (Tuton) dan bimbingan Karil di UPBJJ-UT daerah dengan keterbatasan sinyal internet.",
  },
  {
    code: "MKDU4111",
    name: "Pendidikan Kewarganegaraan",
    faculty: "Fakultas Hukum, Ilmu Sosial, dan Ilmu Politik (FHISIP)",
    program: "Lintas Program Studi",
    sampleTitle: "Evaluasi Partisipasi Politik Pemilih Muda dalam Pemilu Daerah di Era Digital",
    samplePrompt:
      "Bagaimana polarisasi informasi di media sosial memengaruhi kualitas partisipasi politik pemilih pemula di Indonesia, dan sejauh mana pendidikan kewarganegaraan di perguruan tinggi mampu menumbuhkan literasi kritis?",
    sampleCase: "Perilaku pemilih berusia 17-24 tahun pada Pilkada serentak dan tantangan disinformasi di tingkat lokal.",
  },
  {
    code: "EKMA4116",
    name: "Manajemen",
    faculty: "Fakultas Ekonomi dan Bisnis (FEB)",
    program: "S1 Manajemen",
    sampleTitle: "Ketimpangan Perencanaan Arus Kas pada UMKM Kuliner Pascadigitalisasi Pembayaran",
    samplePrompt:
      "Mengapa penggunaan pembayaran digital (QRIS) pada UMKM kuliner tidak otomatis memperbaiki kesehatan arus kas usaha, dan bagaimana fungsi perencanaan serta pengendalian manajemen harus dijalankan oleh pelaku usaha?",
    sampleCase: "UMKM sektor makanan dan minuman skala mikro di perkotaan menengah Indonesia.",
  },
  {
    code: "ADPU4130",
    name: "Pengantar Ilmu Administrasi Negara",
    faculty: "Fakultas Hukum, Ilmu Sosial, dan Ilmu Politik (FHISIP)",
    program: "S1 Administrasi Publik",
    sampleTitle: "Hambatan Integrasi Layanan Publik Digital di Pemerintahan Daerah Kepulauan",
    samplePrompt:
      "Analisis kesenjangan antara kebijakan Sistem Pemerintahan Berbasis Elektronik (SPBE) dengan kapasitas sumber daya manusia aparatur dan akses warga di wilayah kepulauan/perbatasan.",
    sampleCase: "Pelayanan administrasi kependudukan daring di daerah kepulauan dan perbatasan Kalimantan Utara.",
  },
  {
    code: "HKUM4201",
    name: "Hukum Tata Negara",
    faculty: "Fakultas Hukum, Ilmu Sosial, dan Ilmu Politik (FHISIP)",
    program: "S1 Ilmu Hukum",
    sampleTitle: "Batas Kewenangan Pembentukan Peraturan Daerah dalam Sistem Otonomi Daerah",
    samplePrompt:
      "Sejauh mana mekanisme pengawasan pemerintah pusat terhadap Peraturan Daerah (Perda) tetap menjaga prinsip otonomi daerah tanpa menghambat kepastian hukum bagi masyarakat?",
    sampleCase: "Harmonisasi Perda retribusi dan perizinan pasca berlakunya UU Cipta Kerja di tingkat kabupaten/kota.",
  },
  {
    code: "PDGK4101",
    name: "Keterampilan Berbahasa Indonesia SD",
    faculty: "Fakultas Keguruan dan Ilmu Pendidikan (FKIP)",
    program: "S1 PGSD",
    sampleTitle: "Penerapan Literasi Membaca Terbimbing untuk Mengatasi Kesulitan Pemahaman Bacaan Siswa SD",
    samplePrompt:
      "Evaluasi penyebab rendahnya kemampuan memahami teks informatif pada siswa kelas tinggi sekolah dasar di luar Jawa, lalu susun rancangan pembelajaran membaca terbimbing yang sesuai kurikulum berlaku.",
    sampleCase: "Sekolah dasar negeri dengan keterbatasan koleksi buku bacaan bermutu non-pelajaran.",
  },
];

export const UT_FACULTIES = [
  "Fakultas Hukum, Ilmu Sosial, dan Ilmu Politik (FHISIP)",
  "Fakultas Ekonomi dan Bisnis (FEB)",
  "Fakultas Keguruan dan Ilmu Pendidikan (FKIP)",
  "Fakultas Sains dan Teknologi (FST)",
  "Sekolah Pascasarjana (SPs)",
];

export const INITIAL_FORM_STATE: PaperFormState = {
  docType: "makalah",
  title: "",
  topicPrompt: "",
  courseCode: "",
  courseName: "",
  studentName: "",
  studentNim: "",
  studyProgram: "S1 Administrasi Publik",
  faculty: UT_FACULTIES[0],
  tutorName: "",
  upbjjCity: "Tarakan",
  year: String(new Date().getFullYear()),
  includePreface: true,
  includeToc: true,
  separateLitReview: false,
  depth: "standar",
  citationStyle: "dkk",
  caseContext: "",
  coverLogoDataUrl: "",
  references: [],
};
