/**
 * Nongkrong Arena — Backend Controller
 * Google Apps Script Web App (Monolith)
 *
 * Catatan arsitektur:
 * - Aplikasi ini SENGAJA tidak memakai database / Google Sheets (keputusan pengguna:
 *   skor cukup tampil selama sesi berjalan). Karena itu tidak ada file setup.gs.
 * - code.gs hanya bertugas: (1) menyajikan antarmuka doGet, (2) membagikan bank konten.
 * - Seluruh logika permainan berjalan di memori browser (pass-and-play, nol loading berulang).
 */

// ============================================================================
// ROUTING ANTARMUKA
// ============================================================================

function doGet() {
  var template = HtmlService.createTemplateFromFile('index');
  template.bankKonten = JSON.stringify(getBankKonten());
  return template.evaluate()
    .setTitle('Nongkrong Arena')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ============================================================================
// BANK KONTEN (satu sumber kebenaran, tidak ada data dummy di sisi frontend)
// ============================================================================

/** Kategori + huruf untuk game ABC 5 Dasar. */
var ABC_KATEGORI = [
  // Alam & Geografi
  'NAMA HEWAN',
  'NAMA BUAH',
  'NAMA SAYURAN',
  'NAMA TANAMAN / TUMBUHAN',
  'NAMA KOTA DI INDONESIA',
  'NAMA NEGARA DI DUNIA',
  'NAMA TEMPAT WISATA',

  // Makanan & Minuman
  'MAKANAN INDONESIA',
  'MAKANAN LUAR NEGERI',
  'JAJANAN / CAMILAN',
  'MINUMAN',
  'JENIS KUE / ROTI',
  'BAHAN MASAKAN / BUMBU DAPUR',

  // Benda & Sehari-hari
  'BENDA DI RUMAH',
  'BENDA DI DAPUR',
  'BENDA DI SEKOLAH / KANTOR',
  'BENDA YANG BISA DIBAWA DI TAS',
  'BARANG ELEKTRONIK / GADGET',
  'PAKAIAN & AKSESORIS',
  'KENDARAAN / ALAT TRANSPORTASI',
  'PERKAKAS / ALAT KERJA',

  // Orang, Profesi & Aktivitas
  'NAMA ORANG (LAKI-LAKI)',
  'NAMA ORANG (PEREMPUAN)',
  'PROFESI / PEKERJAAN',
  'ANGGOTA TUBUH',
  'KATA KERJA / AKTIVITAS SEHARI-HARI',
  'HOBI / KEGIATAN WAKTU LUANG',

  // Hiburan, Pop Culture & Brand
  'NAMA ARTIS / PUBLIC FIGURE',
  'JUDUL LAGU',
  'JUDUL FILM / SERIAL',
  'NAMA SERIES DRAKOR / DRACIN / DRATHAI / DRAMAINDO',
  'TOKOH KARTUN / ANIME / FILM',
  'NAMA GAME',
  'NAMA APLIKASI / WEBSITE',
  'MEREK / BRAND TERKENAL',
  'ATLET / PEMAIN OLAHRAGA',
  'JENIS OLAHRAGA',
  'ALAT MUSIK',

  // Tempat & Umum
  'TEMPAT UMUM / FASILITAS',
  'SESUATU YANG ADA DI MALL'
];

/**
 * Huruf yang dipakai. Q, X, Z sengaja dibuang karena nyaris tidak ada
 * kata Indonesia umum yang dimulai dengan huruf tersebut.
 */
var ABC_HURUF = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L',
  'M', 'N', 'O', 'P', 'R', 'S', 'T', 'U', 'V', 'W', 'Y'];

/** Pasangan kata Impostor: [KATA_WARGA, KATA_IMPOSTOR, HINT_MR_WHITE]. Sengaja berdekatan agar debat seru. */
var IMPOSTOR_PASANGAN = [
  ['Sate', 'Sosis', 'Makanan olahan daging'],
  ['Bakso', 'Siomay', 'Makanan kuah / jajanan gurih'],
  ['Kucing', 'Anjing', 'Hewan peliharaan'],
  ['Bebek', 'Angsa', 'Hewan unggas air'],
  ['Es Teh', 'Es Jeruk', 'Minuman dingin segar'],
  ['Nasi Goreng', 'Kwetiau', 'Makanan berat digoreng'],
  ['Motor', 'Sepeda', 'Kendaraan roda dua'],
  ['Kopi', 'Teh', 'Minuman seduh'],
  ['Pantai', 'Gunung', 'Tempat wisata alam'],
  ['Bioskop', 'Konser', 'Tempat hiburan / tontonan'],
  ['Martabak Manis', 'Martabak Telur', 'Jajanan malam'],
  ['Angkot', 'Bus', 'Transportasi umum darat'],
  ['Bakwan', 'Tahu Isi', 'Gorengan'],
  ['Indomie Goreng', 'Mie Kuah', 'Makanan mi'],
  ['Kipas Angin', 'AC', 'Alat pendingin ruangan'],
  ['Pesawat', 'Helikopter', 'Transportasi udara'],
  ['Sepatu', 'Sandal', 'Alas kaki'],
  ['Warteg', 'Restoran Padang', 'Tempat makan nasi'],
  ['KRL', 'MRT', 'Transportasi rel perkotaan'],
  ['Durian', 'Nangka', 'Buah berkulit duri / kuning'],
  ['Ojek Online', 'Taksi', 'Jasa transportasi'],
  ['Tempe', 'Tahu', 'Makanan berbahan kedelai'],
  ['Kolam Renang', 'Danau', 'Tempat berisi air luas'],
  ['Gunung Bromo', 'Gunung Rinjani', 'Gunung wisata Indonesia'],
  ['Catur', 'Othello', 'Permainan papan strategi'],
  ['Sunscreen', 'Losion Anti Nyamuk', 'Produk oles kulit'],
  ['Karaoke', 'Konser Musik', 'Hiburan bernyanyi'],
  ['Tukang Parkir', 'Satpam', 'Profesi penjaga area'],
  ['Empal Gentong', 'Rendang', 'Masakan daging khas Indonesia'],
  ['Kartu Remi', 'Kartu Uno', 'Permainan kartu'],
  ['Nasi Uduk', 'Nasi Kuning', 'Menu sarapan nasi'],
  ['Bubur Ayam', 'Bubur Kacang Hijau', 'Makanan bertekstur bubur'],
  ['Ayam Geprek', 'Ayam Penyet', 'Olahan ayam pedas'],
  ['Es Campur', 'Es Doger', 'Minuman es tradisional'],
  ['Roti Bakar', 'Roti Tawar', 'Makanan berbahan roti'],
  ['Mobil', 'Truk', 'Kendaraan roda empat / lebih'],
  ['Kereta Api', 'Trem', 'Kendaraan di atas rel'],
  ['Jam Tangan', 'Gelang', 'Aksesori di pergelangan tangan'],
  ['Kacamata', 'Lensa Kontak', 'Alat bantu penglihatan'],
  ['Kulkas', 'Freezer', 'Elektronik pendingin makanan'],
  ['Wifi', 'Kuota Internet', 'Koneksi internet'],
  ['Bola Basket', 'Bola Voli', 'Olahraga bola tangan'],
  ['Badminton', 'Tenis Meja', 'Olahraga pakai raket / bet'],
  ['Bantal', 'Guling', 'Perlengkapan tidur'],
  ['Selimut', 'Sprei', 'Kain tempat tidur'],
  ['Sapu', 'Pel', 'Alat bersih-bersih lantai'],
  ['Sampo', 'Sabun', 'Perlengkapan mandi'],
  ['Sikat Gigi', 'Pasta Gigi', 'Perlengkapan gosok gigi'],
  ['Hujan', 'Gerimis', 'Cuaca turun air dari langit'],
  ['Pensil', 'Pulpen', 'Alat tulis']
];

/**
 * Bank Tebak Gambar.
 * Ilustrasi berupa SVG inline (bukan tautan internet) supaya 100% tahan offline
 * dan tidak pernah gagal dimuat. Kolom `petunjuk` dipakai sebagai mode cadangan.
 * Untuk menambah soal dari tautan foto internet, cukup tambahkan entri baru
 * dengan properti `gambar` berisi URL dan biarkan `svg` kosong.
 */
var TEBAK_GAMBAR = [
  {
    jawaban: 'apel', alias: ['buah apel', 'apple'],
    petunjuk: 'Buah bulat, biasanya merah, bertangkai di atasnya.',
    svg: '<svg viewBox="0 0 200 200"><circle cx="100" cy="120" r="56" fill="#DC5B4F"/><circle cx="108" cy="112" r="48" fill="#E26A5E"/><path d="M100 66v-24" stroke="#7A4A25" stroke-width="8" stroke-linecap="round"/><path d="M104 58c14-18 34-16 36-14-6 18-24 24-36 14z" fill="#4CAF6D"/></svg>'
  },
  {
    jawaban: 'pisang', alias: ['buah pisang', 'banana'],
    petunjuk: 'Buah berwarna kuning dan melengkung.',
    svg: '<svg viewBox="0 0 200 200"><path d="M40 66c-6 60 38 104 102 104 18 0 22-20 4-24-44-12-72-42-76-82-2-16-28-14-30 2z" fill="#F0C33C" stroke="#C99A22" stroke-width="5"/></svg>'
  },
  {
    jawaban: 'kucing', alias: ['cat', 'meong'],
    petunjuk: 'Hewan berbulu, suaranya mengeong.',
    svg: '<svg viewBox="0 0 200 200"><path d="M52 62l4-36 32 24z" fill="#8FA3BF"/><path d="M148 62l-4-36-32 24z" fill="#8FA3BF"/><circle cx="100" cy="114" r="56" fill="#A8B8CF"/><circle cx="80" cy="102" r="8" fill="#1B2740"/><circle cx="120" cy="102" r="8" fill="#1B2740"/><path d="M92 130h16l-8 10z" fill="#E07A8A"/><path d="M58 128h28M58 140h28M114 128h28M114 140h28" stroke="#1B2740" stroke-width="3" stroke-linecap="round"/></svg>'
  },
  {
    jawaban: 'ikan', alias: ['fish'],
    petunjuk: 'Hewan yang hidup di air dan berenang.',
    svg: '<svg viewBox="0 0 200 200"><path d="M148 100l38-30v60z" fill="#3DA5C9"/><ellipse cx="92" cy="100" rx="62" ry="42" fill="#5BC2E0"/><path d="M92 58l18-28 18 28z" fill="#3DA5C9"/><circle cx="64" cy="88" r="8" fill="#123047"/><path d="M74 114c12 9 26 9 36 0" stroke="#123047" stroke-width="4" fill="none" stroke-linecap="round"/></svg>'
  },
  {
    jawaban: 'rumah', alias: ['house', 'tempat tinggal'],
    petunjuk: 'Tempat orang tinggal, punya atap dan pintu.',
    svg: '<svg viewBox="0 0 200 200"><path d="M26 98L100 38l74 60z" fill="#D2694F"/><rect x="48" y="98" width="104" height="70" fill="#EDE3D4"/><rect x="88" y="124" width="26" height="44" fill="#8B5E3C"/><rect x="58" y="112" width="24" height="24" fill="#7FC7E8"/><rect x="118" y="112" width="24" height="24" fill="#7FC7E8"/></svg>'
  },
  {
    jawaban: 'payung', alias: ['umbrella'],
    petunjuk: 'Dipakai saat hujan, ada pegangan di bawahnya.',
    svg: '<svg viewBox="0 0 200 200"><path d="M22 108c0-46 35-74 78-74s78 28 78 74z" fill="#D9534F"/><path d="M22 108c13 13 27 13 39 0 12 13 26 13 39 0 12 13 26 13 39 0 13 13 27 13 39 0z" fill="#B8433F"/><rect x="96" y="34" width="9" height="20" rx="4" fill="#5A6478"/><path d="M100 108v54c0 12 10 20 22 20s20-8 20-18" stroke="#5A6478" stroke-width="9" fill="none" stroke-linecap="round"/></svg>'
  },
  {
    jawaban: 'jam dinding', alias: ['jam', 'clock'],
    petunjuk: 'Alat penunjuk waktu, dipasang di dinding.',
    svg: '<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="74" fill="#EDE3D4" stroke="#3F4A61" stroke-width="9"/><path d="M100 100V54M100 100l32 24" stroke="#3F4A61" stroke-width="9" stroke-linecap="round"/><circle cx="100" cy="100" r="8" fill="#D9534F"/><circle cx="100" cy="44" r="5" fill="#3F4A61"/><circle cx="156" cy="100" r="5" fill="#3F4A61"/><circle cx="100" cy="156" r="5" fill="#3F4A61"/><circle cx="44" cy="100" r="5" fill="#3F4A61"/></svg>'
  },
  {
    jawaban: 'sepeda', alias: ['bicycle', 'sepeda ontel'],
    petunjuk: 'Kendaraan roda dua, digerakkan dengan dikayuh.',
    svg: '<svg viewBox="0 0 200 200" fill="none"><circle cx="54" cy="134" r="40" stroke="#3F4A61" stroke-width="8"/><circle cx="146" cy="134" r="40" stroke="#3F4A61" stroke-width="8"/><path d="M54 134l36-62h40l16 62M90 72h34M126 72l20 62M90 72l19 62" stroke="#D9534F" stroke-width="8" stroke-linecap="round"/><path d="M122 56h26" stroke="#3F4A61" stroke-width="8" stroke-linecap="round"/></svg>'
  },
  {
    jawaban: 'bunga matahari', alias: ['sunflower', 'bunga'],
    petunjuk: 'Bunga besar berwarna kuning, selalu menghadap matahari.',
    svg: '<svg viewBox="0 0 200 200"><path d="M100 126v60" stroke="#4CAF6D" stroke-width="11" stroke-linecap="round"/><path d="M100 162c-20 0-32-11-36-24 20-2 32 7 36 24z" fill="#4CAF6D"/><g fill="#F2B01E"><ellipse cx="100" cy="46" rx="15" ry="27"/><ellipse cx="100" cy="46" rx="15" ry="27" transform="rotate(45 100 100)"/><ellipse cx="100" cy="46" rx="15" ry="27" transform="rotate(90 100 100)"/><ellipse cx="100" cy="46" rx="15" ry="27" transform="rotate(135 100 100)"/><ellipse cx="100" cy="46" rx="15" ry="27" transform="rotate(180 100 100)"/><ellipse cx="100" cy="46" rx="15" ry="27" transform="rotate(225 100 100)"/><ellipse cx="100" cy="46" rx="15" ry="27" transform="rotate(270 100 100)"/><ellipse cx="100" cy="46" rx="15" ry="27" transform="rotate(315 100 100)"/></g><circle cx="100" cy="100" r="27" fill="#7A4A25"/></svg>'
  },
  {
    jawaban: 'perahu', alias: ['kapal', 'boat', 'perahu layar'],
    petunjuk: 'Kendaraan air, ada layar dan tiangnya.',
    svg: '<svg viewBox="0 0 200 200"><path d="M26 128h148l-24 46H50z" fill="#8B5E3C"/><rect x="96" y="30" width="9" height="100" rx="4" fill="#5A6478"/><path d="M110 44l54 84h-54z" fill="#EDE3D4"/><path d="M92 62L48 128h44z" fill="#D9534F"/></svg>'
  },
  {
    jawaban: 'bulan', alias: ['moon', 'bintang', 'bulan dan bintang'],
    petunjuk: 'Benda langit yang terlihat saat malam.',
    svg: '<svg viewBox="0 0 200 200"><circle cx="130" cy="86" r="30" fill="#F2D06B"/><circle cx="142" cy="76" r="28" fill="#0A1120"/><path d="M44 40l8 24 24 8-24 8-8 24-8-24-24-8 24-8z" fill="#F2D06B"/><path d="M154 138l5 15 15 5-15 5-5 15-5-15-15-5 15-5z" fill="#F2D06B"/><path d="M78 150l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#F2D06B"/></svg>'
  },
  {
    jawaban: 'pohon', alias: ['tree', 'pohon besar'],
    petunjuk: 'Tumbuhan tinggi berbatang kayu dan berdaun rimbun.',
    svg: '<svg viewBox="0 0 200 200"><rect x="91" y="112" width="18" height="70" rx="7" fill="#8B5E3C"/><circle cx="100" cy="90" r="46" fill="#4CAF6D"/><circle cx="64" cy="112" r="32" fill="#3E9A5F"/><circle cx="136" cy="112" r="32" fill="#3E9A5F"/><circle cx="100" cy="66" r="30" fill="#57C07C"/></svg>'
  },
  {
    jawaban: 'kunci', alias: ['key'],
    petunjuk: 'Benda kecil untuk membuka pintu.',
    svg: '<svg viewBox="0 0 200 200"><circle cx="62" cy="100" r="34" fill="none" stroke="#D9B23C" stroke-width="17"/><rect x="96" y="91" width="82" height="17" fill="#D9B23C"/><rect x="138" y="108" width="15" height="24" fill="#D9B23C"/><rect x="164" y="108" width="14" height="17" fill="#D9B23C"/></svg>'
  },
  {
    jawaban: 'buku', alias: ['book'],
    petunjuk: 'Kumpulan halaman berisi tulisan, dibaca orang.',
    svg: '<svg viewBox="0 0 200 200"><path d="M100 58c-16-13-42-17-60-15v112c18-2 44 2 60 15z" fill="#EDE3D4" stroke="#3F4A61" stroke-width="6"/><path d="M100 58c16-13 42-17 60-15v112c-18-2-44 2-60 15z" fill="#F6EFE4" stroke="#3F4A61" stroke-width="6"/><path d="M100 58v112" stroke="#3F4A61" stroke-width="6"/></svg>'
  },
  {
    jawaban: 'bola', alias: ['ball', 'bola sepak', 'bola kaki'],
    petunjuk: 'Benda bulat, dipakai untuk bermain sepak bola.',
    svg: '<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="66" fill="#E9EDF3" stroke="#2B3648" stroke-width="7"/><path d="M100 72l24 17-9 28h-30l-9-28z" fill="#2B3648"/><path d="M100 34l14 21M172 88l-25 2M150 160l-15-21M50 160l15-21M28 88l25 2" stroke="#2B3648" stroke-width="7" stroke-linecap="round"/></svg>'
  },
  {
    jawaban: 'gelas', alias: ['glass', 'gelas air'],
    petunjuk: 'Wadah untuk minum, terbuat dari kaca.',
    svg: '<svg viewBox="0 0 200 200"><path d="M60 38h80l-11 122a11 11 0 0 1-11 10H82a11 11 0 0 1-11-10z" fill="#CFE6F2" fill-opacity=".5" stroke="#7FA6C4" stroke-width="7"/><path d="M68 106h64l-6 54a11 11 0 0 1-11 10H85a11 11 0 0 1-11-10z" fill="#5FB6DE"/></svg>'
  },
  {
    jawaban: 'gitar', alias: ['guitar'],
    petunjuk: 'Alat musik berdawai, dipetik dengan jari.',
    svg: '<svg viewBox="0 0 200 200"><circle cx="100" cy="138" r="48" fill="#C9803C"/><circle cx="100" cy="138" r="19" fill="#5A3A1C"/><rect x="92" y="18" width="17" height="96" rx="5" fill="#8B5E3C"/><rect x="80" y="12" width="42" height="19" rx="8" fill="#5A3A1C"/></svg>'
  },
  {
    jawaban: 'es krim', alias: ['eskrim', 'ice cream'],
    petunjuk: 'Makanan dingin manis, ada cone di bawahnya.',
    svg: '<svg viewBox="0 0 200 200"><path d="M58 100h84l-42 82z" fill="#D9A45B"/><circle cx="100" cy="70" r="36" fill="#F1A7B7"/><circle cx="74" cy="94" r="25" fill="#F7D06B"/><circle cx="126" cy="94" r="25" fill="#8FD9A8"/></svg>'
  },
  {
    jawaban: 'sendok', alias: ['spoon'],
    petunjuk: 'Alat makan, ada mangkuk kecil dan tangkainya.',
    svg: '<svg viewBox="0 0 200 200"><ellipse cx="58" cy="56" rx="33" ry="29" fill="#DAE1EB" stroke="#8A97AA" stroke-width="6"/><ellipse cx="58" cy="54" rx="18" ry="15" fill="#F2F5FA"/><path d="M74 82l50 90" stroke="#8A97AA" stroke-width="23" stroke-linecap="round"/><path d="M74 82l50 90" stroke="#DAE1EB" stroke-width="14" stroke-linecap="round"/></svg>'
  },
  {
    jawaban: 'topi', alias: ['hat', 'topi pet'],
    petunjuk: 'Dipakai di kepala, ada bagian melengkung di depan.',
    svg: '<svg viewBox="0 0 200 200"><path d="M52 118c0-30 21-52 48-52s48 22 48 52z" fill="#2F5C8F"/><path d="M30 118h140a8 8 0 0 1 0 16H30a8 8 0 0 1 0-16z" fill="#22456B"/><path d="M100 66v52" stroke="#22456B" stroke-width="5"/><circle cx="100" cy="64" r="9" fill="#D9534F"/></svg>'
  },
  {
    jawaban: 'bintang laut', alias: ['starfish', 'bintang'],
    petunjuk: 'Hewan laut berbentuk bintang, menempel di karang.',
    svg: '<svg viewBox="0 0 200 200"><path d="M100 26l22 52 56 6-42 38 12 55-48-29-48 29 12-55-42-38 56-6z" fill="#E8734A" stroke="#C4542F" stroke-width="6" stroke-linejoin="round"/><circle cx="100" cy="100" r="7" fill="#F6A98C"/><circle cx="80" cy="70" r="5" fill="#F6A98C"/><circle cx="122" cy="72" r="5" fill="#F6A98C"/><circle cx="70" cy="116" r="5" fill="#F6A98C"/><circle cx="130" cy="114" r="5" fill="#F6A98C"/></svg>'
  },
  {
    jawaban: 'kue ulang tahun', alias: ['kue', 'birthday cake', 'kue tart'],
    petunjuk: 'Makanan manis bertingkat, ada lilin di atasnya.',
    svg: '<svg viewBox="0 0 200 200"><rect x="34" y="118" width="132" height="54" rx="8" fill="#E8B0B8"/><rect x="34" y="118" width="132" height="16" fill="#F3D3D8"/><rect x="52" y="86" width="96" height="32" rx="6" fill="#D9939E"/><rect x="52" y="86" width="96" height="12" fill="#F3D3D8"/><rect x="96" y="56" width="9" height="30" rx="4" fill="#F2D06B"/><path d="M100 40c8 8 8 16 0 16s-8-8 0-16z" fill="#E8734A"/><circle cx="72" cy="136" r="4" fill="#D9534F"/><circle cx="104" cy="146" r="4" fill="#3F8FC4"/><circle cx="136" cy="134" r="4" fill="#4CAF6D"/></svg>'
  },
  {
    jawaban: 'lampu', alias: ['bohlam', 'light bulb', 'lampu bohlam'],
    petunjuk: 'Alat penerang, bentuknya bulat dengan benang di dalamnya.',
    svg: '<svg viewBox="0 0 200 200"><circle cx="100" cy="86" r="48" fill="#F7E08A" stroke="#D8B840" stroke-width="6"/><path d="M82 130v18a18 18 0 0 0 36 0v-18" fill="#C8D1DF" stroke="#8A97AA" stroke-width="6"/><rect x="84" y="150" width="32" height="9" rx="4" fill="#8A97AA"/><rect x="86" y="163" width="28" height="9" rx="4" fill="#8A97AA"/><path d="M84 92l14 14M116 92l-14 14" stroke="#D8B840" stroke-width="6" stroke-linecap="round"/></svg>'
  },
  {
    jawaban: 'tas', alias: ['bag', 'tas punggung', 'ransel'],
    petunjuk: 'Wadah barang, dipakai di punggung dengan tali.',
    svg: '<svg viewBox="0 0 200 200"><rect x="36" y="78" width="128" height="92" rx="14" fill="#8B6B4A" stroke="#6B5033" stroke-width="6"/><path d="M74 78V62a26 26 0 0 1 52 0v16" fill="none" stroke="#6B5033" stroke-width="9"/><rect x="36" y="112" width="128" height="14" fill="#6B5033" opacity=".35"/><rect x="90" y="106" width="20" height="26" rx="5" fill="#D8B840"/></svg>'
  },
  {
    jawaban: 'layang-layang', alias: ['layangan', 'kite'],
    petunjuk: 'Mainan terbang, ada benang panjang dan ekornya.',
    svg: '<svg viewBox="0 0 200 200"><path d="M100 22l52 58-52 58-52-58z" fill="#E8734A" stroke="#C4542F" stroke-width="6" stroke-linejoin="round"/><path d="M100 22v116M48 80h104" stroke="#C4542F" stroke-width="5"/><path d="M100 138c-4 20 14 24 8 44" stroke="#8A97AA" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M104 152l-14 6 12 8-12 8" stroke="#3F8FC4" stroke-width="4" fill="none" stroke-linecap="round"/></svg>'
  },
  {
    jawaban: 'sapu', alias: ['broom', 'sapu lantai'],
    petunjuk: 'Alat bersih-bersih, ada tangkai dan serat di bawahnya.',
    svg: '<svg viewBox="0 0 200 200"><rect x="70" y="26" width="17" height="106" rx="8" transform="rotate(12 78 79)" fill="#C9A06A" stroke="#9A7540" stroke-width="5"/><path d="M62 120h78l14 56H48z" fill="#E0C276" stroke="#B79A46" stroke-width="5" stroke-linejoin="round"/><path d="M76 132v40M100 132v40M124 132v40" stroke="#B79A46" stroke-width="5"/></svg>'
  },
  {
    jawaban: 'palu', alias: ['martil', 'hammer'],
    petunjuk: 'Alat tukang, dipakai untuk memukul paku.',
    svg: '<svg viewBox="0 0 200 200"><rect x="88" y="88" width="21" height="90" rx="8" fill="#C9A06A" stroke="#9A7540" stroke-width="5"/><rect x="46" y="44" width="106" height="34" rx="8" fill="#98A4B4" stroke="#5A6478" stroke-width="6"/><rect x="46" y="74" width="106" height="12" rx="5" fill="#7C8797"/></svg>'
  },
  {
    jawaban: 'sepatu', alias: ['shoe', 'sepatu kulit'],
    petunjuk: 'Dipakai di kaki, ada talinya.',
    svg: '<svg viewBox="0 0 200 200"><path d="M30 138c0-22 14-30 30-34l30-24 26 14 34 10c16 4 24 12 24 24v10a8 8 0 0 1-8 8H38a8 8 0 0 1-8-8z" fill="#3F4A61" stroke="#2B3648" stroke-width="6" stroke-linejoin="round"/><path d="M60 104l24 12M76 92l24 12" stroke="#EDE3D4" stroke-width="5" stroke-linecap="round"/><path d="M26 146h148" stroke="#EDE3D4" stroke-width="6" stroke-linecap="round"/></svg>'
  },
  {
    jawaban: 'cincin', alias: ['ring', 'cincin emas'],
    petunjuk: 'Perhiasan kecil, dipakai di jari dan ada batunya.',
    svg: '<svg viewBox="0 0 200 200"><circle cx="100" cy="132" r="42" fill="none" stroke="#D8B840" stroke-width="15"/><path d="M100 84l-22 26h44z" fill="#7FD3F0" stroke="#4AA5C4" stroke-width="5" stroke-linejoin="round"/></svg>'
  },
  {
    jawaban: 'gunting', alias: ['scissors', 'gunting kertas'],
    petunjuk: 'Alat pemotong, punya dua mata dan dua lubang jari.',
    svg: '<svg viewBox="0 0 200 200"><path d="M62 34l66 92M138 34L72 126" stroke="#98A4B4" stroke-width="12" stroke-linecap="round"/><circle cx="56" cy="146" r="20" fill="none" stroke="#D9534F" stroke-width="11"/><circle cx="132" cy="152" r="20" fill="none" stroke="#D9534F" stroke-width="11"/><circle cx="100" cy="112" r="8" fill="#5A6478"/></svg>'
  }
];

/** Teks aturan main, dibaca dari backend agar frontend tidak menyimpan konten sendiri. */
var ATURAN_MAIN = {
  abc5: [
    'Satu kombinasi Kategori + Huruf diacak di tengah meja.',
    'Pemain berebutan menyebutkan kata secara lisan, tidak boleh sama!',
    'Pemain yang menjawab benar dan bukan yang terakhir mendapat 1 poin.',
    'Pemain yang menjawab terakhir atau tidak menjawab sama sekali tidak mendapat poin (0 poin).',
    'Centang pemain yang berhasil menjawab (+1 poin). Permainan langsung selesai saat ada pemain yang duluan mencapai target nilai sempurna (5, 10, 15, atau 20 poin)!',
    'Di akhir permainan, pemain dengan poin paling rendah mendapat hukuman Truth or Dare!'
  ],
  impostor: [
    'Satu atau beberapa pemain diacak jadi impostor. Mereka mendapat kata yang sedikit berbeda dari yang lain.',
    'Role opsional Mr. White: tidak mendapat kata (bisa diatur pakai hint tema umum atau tanpa hint sama sekali) dan harus berpura-pura tahu.',
    'HP dioper bergiliran untuk melihat kata. Ketuk kartu untuk membalik dan membuka katamu, lalu ketuk lagi untuk menutup.',
    'Setiap putaran, aplikasi mengacak siapa yang bicara lebih dulu. Sebutkan ciri katamu tanpa menyebut katanya.',
    'Diskusi 3 menit, lalu HP diputar ke setiap pemain yang masih main untuk melakukan voting secara rahasia.',
    'Pemain dengan suara terbanyak tereliminasi (jika seri, tidak ada yang gugur). Role pemain yang tereliminasi tetap dirahasiakan hingga permainan selesai!',
    'Warga menang kalau semua impostor gugur. Impostor menang kalau jumlah mereka tinggal sama atau lebih banyak dari warga.',
    'Poin akhir: warga yang menang masing-masing dapat 20, impostor yang menang masing-masing dapat 30.'
  ],
  tebakgambar: [
    'Satu gambar atau teka-teki visual muncul di tengah meja (Total 10 ronde).',
    'Pemain berebutan menebak jawabannya secara lisan dan bergantian menyebutkan tebakan.',
    'Tekan "Buka Kunci Jawaban" untuk memeriksa jawaban asli gambar.',
    'Pemain yang berhasil menebak benar bukan orang terakhir mendapat 1 poin.',
    'Orang yang menebak terakhir atau tidak menjawab mendapat 0 poin. Centang pemain yang berhasil lalu lanjut ronde berikutnya.'
  ]
};

// ============================================================================
// API
// ============================================================================

/**
 * Mengirim seluruh bank konten ke frontend sekali di awal.
 * Setelah ini permainan berjalan penuh di memori browser.
 */
function getBankKonten() {
  return {
    kategori: ABC_KATEGORI,
    huruf: ABC_HURUF,
    impostor: IMPOSTOR_PASANGAN,
    tebak: TEBAK_GAMBAR,
    aturan: ATURAN_MAIN
  };
}
