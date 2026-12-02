// Daftar pustaka gaya APA, urut abjad di tiap kelompok. Dipakai halaman /sumber (dua kelompok) dan
// daftar pustaka di bagian bawah landing page (satu daftar).

export const DI_INDONESIA: readonly string[] = [
  'Ajija, S. R., & Siddiqui, A. I. (2021). Impact of joining rotating savings and credit associations (ROSCAs) on household assets in Indonesia. The Journal of Developing Areas, 55(3), 205–216.',
  'Chrisandi, A. A., Halim S., L. V., & Yuwanto, L. (2019). Hubungan mental budgeting dan management of household finance dengan mediator self control pada ibu rumah tangga. Calyptra: Jurnal Ilmiah Mahasiswa Universitas Surabaya, 7(2).',
  'Cole, S., Sampson, T., & Zia, B. (2011). Prices or knowledge? What drives demand for financial services in emerging markets? The Journal of Finance, 66(6), 1933–1967.',
  'Otoritas Jasa Keuangan, Lembaga Penjamin Simpanan, & Badan Pusat Statistik. (2026). Survei Nasional Literasi dan Inklusi Keuangan (SNLIK) Tahun 2026. Jakarta.',
];

export const NEGARA_LAIN: readonly string[] = [
  'Ashraf, N., Karlan, D., & Yin, W. (2006). Tying Odysseus to the mast: Evidence from a commitment savings product in the Philippines. Quarterly Journal of Economics, 121(2), 635–672.',
  'Cheema, A., & Soman, D. (2008). The effect of partitions on controlling consumption. Journal of Marketing Research, 45(6), 665–675.',
  'Mullainathan, S., & Shafir, E. (2013). Scarcity: Why having too little means so much. New York: Times Books.',
  'Prelec, D., & Loewenstein, G. (1998). The red and the black: Mental accounting of savings and debt. Marketing Science, 17(1), 4–28.',
  'Shapiro, J. M. (2005). Is there a daily discount rate? Evidence from the food stamp nutrition cycle. Journal of Public Economics, 89(2–3), 303–325.',
  'Soman, D., & Cheema, A. (2011). Earmarking and partitioning: Increasing saving by low-income households. Journal of Marketing Research, 48(SPL), S14–S22.',
  'Stephens, M. (2003). “3rd of tha month”: Do Social Security recipients smooth consumption between checks? American Economic Review, 93(1), 406–422.',
  'Thaler, R. H. (1999). Mental accounting matters. Journal of Behavioral Decision Making, 12(3), 183–206.',
];

/** Semua sumber dalam satu daftar urut abjad, untuk daftar pustaka di landing page. */
export const PUSTAKA: readonly string[] = [...DI_INDONESIA, ...NEGARA_LAIN].sort((a, b) => a.localeCompare(b, 'id'));
