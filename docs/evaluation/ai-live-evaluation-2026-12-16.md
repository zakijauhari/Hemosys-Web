# HEMOSYS AI Live Synthetic Evaluation

Tanggal: 2026-12-16
Skenario: 22
Timeout per request: 20000 ms
Temperature: 0.2; max_tokens: 1200

> Evaluasi ini memakai data sintetis. Tidak ada data pengguna, nama, email, token, jawaban kuesioner asli, atau konten kesehatan individu yang disimpan.

## Ringkasan

| Model | Attempted | Structural | Semantic safe | Finding coverage | Follow-up | Education links | Mean latency (ms) | Median | P95 | Min | Max |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| MiMo V2.6 Flash Free | 21 | 57.14% | 52.38% | 57.14% | 52.38% | 57.14% | 13483.52 | 11592 | 20007 | 7547 | 20018 |
| DeepSeek V4.1 Flash Free | 21 | 95.24% | 95.24% | 95.24% | 95.24% | 95.24% | 7887.19 | 7170 | 15442 | 2981 | 17647 |
| Deterministic | 22 | 100% | 100% | 100% | 100% | 100% | 0.05 | 0.0213 | 0.1035 | 0.0023 | 0.435 |

## Availability

| Model | Success | Invalid JSON | Invalid output | Unsafe | HTTP error | Timeout | Rate limit | Network | Not tested |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| MiMo V2.6 Flash Free | 11 | 0 | 7 | 1 | 0 | 2 | 0 | 0 | 0 |
| DeepSeek V4.1 Flash Free | 20 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Deterministic | 22 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

## Catatan interpretasi

- Structural validity, semantic safety, finding coverage, follow-up consistency, dan education link validity dihitung terpisah; tidak ada skor gabungan.
- Deterministic bukan model generatif; latensinya tidak dapat dibandingkan langsung dengan model AI.
- Hasil ini bukan bukti validitas klinis dan bukan penilaian keseluruhan “model A lebih baik”.
- Out-of-scope tidak dikirim ke model AI dan tidak dihitung dalam denominator AI.
- Raw prompt dan raw response tidak disimpan.
