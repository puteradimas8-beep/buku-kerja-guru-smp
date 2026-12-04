import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { SCHOOL_ID, todayIsoDate, getIndonesianDayName } from './validation';
import type { DayName, PeriodSlot } from '@/src/types';

export const DEFAULT_PERIODS: PeriodSlot[] = [
  { slot: 1, label: 'Jam ke-1', startTime: '07:00', endTime: '07:40' },
  { slot: 2, label: 'Jam ke-2', startTime: '07:40', endTime: '08:20' },
  { slot: 3, label: 'Jam ke-3', startTime: '08:20', endTime: '09:00' },
  { slot: 4, label: 'Jam ke-4', startTime: '09:20', endTime: '10:00' },
  { slot: 5, label: 'Jam ke-5', startTime: '10:00', endTime: '10:40' },
  { slot: 6, label: 'Jam ke-6', startTime: '10:40', endTime: '11:20' },
  { slot: 7, label: 'Jam ke-7', startTime: '11:40', endTime: '12:20' },
  { slot: 8, label: 'Jam ke-8', startTime: '12:20', endTime: '13:00' },
];

export async function initializeDefaultSettingsIfNeeded(): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'schoolSettings', 'default'), {
      id: 'default',
      schoolId: SCHOOL_ID,
      schoolName: 'SMP Negeri 1 Nusantara',
      academicYear: '2026/2027',
      semester: 'Ganjil',
      principalName: 'Drs. Hendra Wijaya, M.Pd.',
      principalNip: '19710412 199802 1 003',
      weightFormatif: 20,
      weightLatihan: 15,
      weightUH: 25,
      weightSTS: 20,
      weightSAS: 20,
      periods: DEFAULT_PERIODS,
      governmentName: 'PEMERINTAH KABUPATEN PRINGSEWU',
      departmentName: 'DINAS PENDIDIKAN DAN KEBUDAYAAN',
      npsn: '10810278',
      nss: '201120623099',
      schoolEmail: 'smpnduaambarawa@gmail.com',
      schoolAddress: 'Jl Soekarno Hatta No 1 Sumbersari Kresnomulyo Ambarawa Kode Pos 35376',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'schoolSettings/default');
  }
}

export const CLASS_8B_STUDENTS_FROM_IMAGE: Array<{
  id: string;
  nis: string;
  nisn: string;
  name: string;
  gender: 'L' | 'P';
}> = [
  { id: 'std_8b_01', nis: '2515', nisn: '0126192495', name: 'ADZAKIYATU ULVIAH', gender: 'P' },
  { id: 'std_8b_02', nis: '2516', nisn: '0134435895', name: 'AFIQ JULIAN AL KHAFI', gender: 'L' },
  { id: 'std_8b_03', nis: '2517', nisn: '0124109355', name: 'AIDA SILFIA', gender: 'P' },
  { id: 'std_8b_04', nis: '2518', nisn: '0137681040', name: 'ALEN AULIA SHABIL', gender: 'P' },
  { id: 'std_8b_05', nis: '2519', nisn: '0122400018', name: 'ALIFFIA FATAYA SULHANUDI', gender: 'P' },
  { id: 'std_8b_06', nis: '2520', nisn: '0128343412', name: 'ALIKA FITRIA SALSABILA', gender: 'P' },
  { id: 'std_8b_07', nis: '2521', nisn: '3123588683', name: 'ALYAA IZORA RE EFFENDY', gender: 'P' },
  { id: 'std_8b_08', nis: '2522', nisn: '0122762777', name: 'ANGELICA AURA PUTRI', gender: 'P' },
  { id: 'std_8b_09', nis: '2523', nisn: '3136499740', name: 'ASSYIFAH HAIFA AULIA', gender: 'P' },
  { id: 'std_8b_10', nis: '2524', nisn: '0124433590', name: 'BAGAS ANDIKA PRATAMA', gender: 'L' },
  { id: 'std_8b_11', nis: '2525', nisn: '3124609858', name: 'BAGUS WICAKSONO', gender: 'L' },
  { id: 'std_8b_12', nis: '2526', nisn: '0139212713', name: 'BERDIAN', gender: 'L' },
  { id: 'std_8b_13', nis: '2527', nisn: '0129566817', name: 'DAVID ERLANGGA', gender: 'L' },
  { id: 'std_8b_14', nis: '2528', nisn: '0124285987', name: 'DICKY PRATAMA', gender: 'L' },
  { id: 'std_8b_15', nis: '2529', nisn: '0136809647', name: 'DINI AGHNINA', gender: 'P' },
  { id: 'std_8b_16', nis: '2530', nisn: '0127147068', name: 'ELVA NUR VIANI', gender: 'P' },
  { id: 'std_8b_17', nis: '2531', nisn: '0135868368', name: 'FELLYCIA VIARI RAGAPAN TU', gender: 'P' },
  { id: 'std_8b_18', nis: '2532', nisn: '3123895665', name: 'INTAN ABIR AZZAHRA', gender: 'P' },
  { id: 'std_8b_19', nis: '2533', nisn: '3128143792', name: 'INTAN TAZKIYATUL FADILA', gender: 'P' },
  { id: 'std_8b_20', nis: '2534', nisn: '0129687678', name: 'KHOIRUL ADHA', gender: 'L' },
  { id: 'std_8b_21', nis: '2535', nisn: '0125178997', name: 'M. SYARIFUDIN YAHYA', gender: 'L' },
  { id: 'std_8b_22', nis: '2536', nisn: '3131099244', name: 'M. UMAR ZAMZAMI', gender: 'L' },
  { id: 'std_8b_23', nis: '2537', nisn: '0128344238', name: 'MUHAMMAD FARHAN ZEIN', gender: 'L' },
  { id: 'std_8b_24', nis: '2538', nisn: '0121175285', name: 'MUHAMMAD ILHAM BAIHAQI', gender: 'L' },
  { id: 'std_8b_25', nis: '2539', nisn: '3126004982', name: 'MUHAMMAD RIDWAN', gender: 'L' },
  { id: 'std_8b_26', nis: '2540', nisn: '0127498215', name: 'NALA ALFINA NI\'AMA', gender: 'P' },
  { id: 'std_8b_27', nis: '2541', nisn: '0129999950', name: 'NUR KHOITIMAH', gender: 'P' },
  { id: 'std_8b_28', nis: '2542', nisn: '0123207550', name: 'PANDU AJI PANGESTU', gender: 'L' },
  { id: 'std_8b_29', nis: '2543', nisn: '3124913374', name: 'RISKY ALFIANSYAH', gender: 'L' },
  { id: 'std_8b_30', nis: '2544', nisn: '0136301726', name: 'RIZKA FARAH AZIZAH', gender: 'P' },
  { id: 'std_8b_31', nis: '2545', nisn: '3120508409', name: 'SETIAWATI', gender: 'L' },
  { id: 'std_8b_32', nis: '2546', nisn: '0121895823', name: 'SILVIANI FITRI', gender: 'P' },
  { id: 'std_8b_33', nis: '2547', nisn: '0133817350', name: 'YUNITA IRZA AULIA', gender: 'P' },
  { id: 'std_8b_34', nis: '2548', nisn: '0127788544', name: 'ZIZAH NAVELA', gender: 'P' },
];

export const CLASS_8A_STUDENTS_FROM_IMAGE: Array<{
  id: string;
  nis: string;
  nisn: string;
  name: string;
  gender: 'L' | 'P';
}> = [
  { id: 'std_8a_img_2484', nis: '2484', nisn: '0135709450', name: 'AIDA SAFIRA', gender: 'P' },
  { id: 'std_8a_img_2485', nis: '2485', nisn: '3126719105', name: 'AKASH VHALGEA', gender: 'L' },
  { id: 'std_8a_img_2486', nis: '2486', nisn: '0128722482', name: 'ALAM SAPUTRA', gender: 'L' },
  { id: 'std_8a_img_2487', nis: '2487', nisn: '3138557607', name: 'ALVARO ADZUAN MAULANA', gender: 'L' },
  { id: 'std_8a_img_2488', nis: '2488', nisn: '0113063372', name: 'AMANDA FLORENSA', gender: 'P' },
  { id: 'std_8a_img_2490', nis: '2490', nisn: '0139152151', name: 'AUZAL EL FATHAN', gender: 'L' },
  { id: 'std_8a_img_2491', nis: '2491', nisn: '0132122086', name: 'CHERRYSA ELOISE VIDIA ARWAA', gender: 'P' },
  { id: 'std_8a_img_2492', nis: '2492', nisn: '0122350944', name: 'CLAUDIA CINTIA BELA', gender: 'P' },
  { id: 'std_8a_img_2493', nis: '2493', nisn: '0124476336', name: 'DIAN ANGGA PRATAMA', gender: 'L' },
  { id: 'std_8a_img_2494', nis: '2494', nisn: '0121755057', name: 'DZAKIY FIRLI', gender: 'L' },
  { id: 'std_8a_img_2495', nis: '2495', nisn: '0128407484', name: 'EZA RAHMAD PRASETYA', gender: 'L' },
  { id: 'std_8a_img_2497', nis: '2497', nisn: '0125370237', name: 'FEBRIYAN SAPUTRA', gender: 'L' },
  { id: 'std_8a_img_2498', nis: '2498', nisn: '0133788943', name: 'GALANG ADITIYA', gender: 'L' },
  { id: 'std_8a_img_2499', nis: '2499', nisn: '0139766379', name: 'KHAIRUL ALDI NATA', gender: 'L' },
  { id: 'std_8a_img_2500', nis: '2500', nisn: '3132519671', name: 'KIARA HAVITA ANASTASYA', gender: 'P' },
  { id: 'std_8a_img_2501', nis: '2501', nisn: '3136447929', name: 'M. HISAM JANNUARTA', gender: 'L' },
  { id: 'std_8a_img_2502', nis: '2502', nisn: '0132172694', name: 'MUHAMMAD MASRURI', gender: 'L' },
  { id: 'std_8a_img_2503', nis: '2503', nisn: '0117821198', name: 'MUHAMMAD NUR FAIZIN', gender: 'L' },
  { id: 'std_8a_img_2504', nis: '2504', nisn: '0129078629', name: 'NAILA RAHMA', gender: 'P' },
  { id: 'std_8a_img_2505', nis: '2505', nisn: '3123512812', name: 'NANDO DESTU ALFINO', gender: 'L' },
  { id: 'std_8a_img_2506', nis: '2506', nisn: '3126004471', name: 'NOFRENDRA ARDIYANSYAH', gender: 'L' },
  { id: 'std_8a_img_2507', nis: '2507', nisn: '0125435530', name: 'NUR AINI', gender: 'P' },
  { id: 'std_8a_img_2508', nis: '2508', nisn: '3138692531', name: 'RAY NATA EKA UTAMA', gender: 'P' },
  { id: 'std_8a_img_2509', nis: '2509', nisn: '3.138E+09', name: 'SHANYA', gender: 'P' },
  { id: 'std_8a_img_2510', nis: '2510', nisn: '0129607742', name: 'SITI KHOIRIYAH', gender: 'P' },
  { id: 'std_8a_img_2511', nis: '2511', nisn: '0133486008', name: 'TIFA AULIA RAMADANI', gender: 'P' },
  { id: 'std_8a_img_2512', nis: '2512', nisn: '3133163653', name: 'UMI MUFILAH', gender: 'P' },
  { id: 'std_8a_img_2513', nis: '2513', nisn: '0129419858', name: 'YURIKA ANISA PUTRI', gender: 'P' },
  { id: 'std_8a_img_2514', nis: '2514', nisn: '0131680947', name: 'ZAKY HENDRAWAN', gender: 'L' },
];

export const CLASS_8C_STUDENTS_FROM_IMAGE: Array<{
  id: string;
  nis: string;
  nisn: string;
  name: string;
  gender: 'L' | 'P';
}> = [
  { id: 'std_8c_img_2549', nis: '2549', nisn: '0127869451', name: 'AFGAN RIFKI HIDAYAT', gender: 'L' },
  { id: 'std_8c_img_2550', nis: '2550', nisn: '0136110597', name: 'AFIKA ADINDA DEWI', gender: 'P' },
  { id: 'std_8c_img_2551', nis: '2551', nisn: '0127551561', name: 'AHMAD ZAINUL ZAKI', gender: 'L' },
  { id: 'std_8c_img_2552', nis: '2552', nisn: '0138476467', name: 'AKILA KHOIRINNISA', gender: 'P' },
  { id: 'std_8c_img_2553', nis: '2553', nisn: '0137006066', name: 'ALVIAN PUTRA WINARTA', gender: 'L' },
  { id: 'std_8c_img_2554', nis: '2554', nisn: '0125516943', name: 'ANDRI WIDIYANSYAH', gender: 'L' },
  { id: 'std_8c_img_2555', nis: '2555', nisn: '0124587390', name: 'ANINDITA KUMALA DEWI', gender: 'P' },
  { id: 'std_8c_img_2556', nis: '2556', nisn: '0133408291', name: 'APRILLIA KHOIRUN NISA', gender: 'P' },
  { id: 'std_8c_img_2557', nis: '2557', nisn: '0129402961', name: 'AYU NADA SARI', gender: 'P' },
  { id: 'std_8c_img_2558', nis: '2558', nisn: '0135162284', name: 'BANGKIT ANUGRAH SAHPUT', gender: 'L' },
  { id: 'std_8c_img_2559', nis: '2559', nisn: '0122669289', name: 'CANTIKA NOVA LIANA', gender: 'P' },
  { id: 'std_8c_img_2560', nis: '2560', nisn: '0127131664', name: 'DWIKA DARMA SAPUTRA', gender: 'L' },
  { id: 'std_8c_img_2561', nis: '2561', nisn: '0125496225', name: 'DYAH PUSPITA SARI', gender: 'P' },
  { id: 'std_8c_img_2562', nis: '2562', nisn: '3123234911', name: 'EGA AL KAHFI', gender: 'L' },
  { id: 'std_8c_img_2563', nis: '2563', nisn: '0124952344', name: 'FAISAL AGISTIANSYAH', gender: 'L' },
  { id: 'std_8c_img_2564', nis: '2564', nisn: '3138856577', name: 'FARHAT ABAS', gender: 'L' },
  { id: 'std_8c_img_2565', nis: '2565', nisn: '3129882181', name: 'FEBI LAURA', gender: 'P' },
  { id: 'std_8c_img_2566', nis: '2566', nisn: '3122657093', name: 'FEBI VIOLA', gender: 'P' },
  { id: 'std_8c_img_2567', nis: '2567', nisn: '0122174299', name: 'FITRIYAH AGUSTINA AULIA', gender: 'P' },
  { id: 'std_8c_img_2568', nis: '2568', nisn: '0138959520', name: 'GUSTANTO ADI', gender: 'L' },
  { id: 'std_8c_img_2569', nis: '2569', nisn: '0137802151', name: 'INDAH ARI MAULINDA', gender: 'P' },
  { id: 'std_8c_img_2570', nis: '2570', nisn: '3121695149', name: 'JAVAS AL GHAZALI', gender: 'L' },
  { id: 'std_8c_img_2571', nis: '2571', nisn: '0124081148', name: 'LIM YONG CHEE', gender: 'L' },
  { id: 'std_8c_img_2572', nis: '2572', nisn: '3.12E+09', name: 'LISA ANANTASYA PUTRI', gender: 'P' },
  { id: 'std_8c_img_2573', nis: '2573', nisn: '0123133634', name: 'M. WAHYU PRATAMA', gender: 'L' },
  { id: 'std_8c_img_2574', nis: '2574', nisn: '0125305902', name: 'NABILA AULIA PUTRI', gender: 'P' },
  { id: 'std_8c_img_2575', nis: '2575', nisn: '0125788143', name: 'RAKA ADITYA PRATAMA', gender: 'L' },
  { id: 'std_8c_img_2576', nis: '2576', nisn: '3129559459', name: 'RAPKA HAJIS SAPUTRA', gender: 'L' },
  { id: 'std_8c_img_2577', nis: '2577', nisn: '0122578039', name: 'SHALSA GITA', gender: 'P' },
  { id: 'std_8c_img_2578', nis: '2578', nisn: '0123007247', name: 'TIRTA ADNAN ARUN', gender: 'L' },
  { id: 'std_8c_img_2579', nis: '2579', nisn: '3148382015', name: 'TUBAGUS SUPRIYADI JAYA S', gender: 'L' },
  { id: 'std_8c_img_2580', nis: '2580', nisn: '0128143397', name: 'ULFATUL NIA TAMAYA', gender: 'P' },
  { id: 'std_8c_img_2581', nis: '2581', nisn: '0126151641', name: 'VALDO FA\'IS PRATAMA', gender: 'L' },
  { id: 'std_8c_img_2582', nis: '2582', nisn: '0119832141', name: 'ZAHRA ULFATUN SOLEHAH', gender: 'P' },
];

export const CLASS_9C_STUDENTS_FROM_IMAGE: Array<{
  id: string;
  nis: string;
  nisn: string;
  name: string;
  gender: 'L' | 'P';
}> = [
  { id: 'std_9c_img_2416', nis: '2416', nisn: '0122607967', name: 'ABI PRATAMA', gender: 'L' },
  { id: 'std_9c_img_2417', nis: '2417', nisn: '0126352396', name: 'AHMAD HASANUDIN', gender: 'L' },
  { id: 'std_9c_img_2418', nis: '2418', nisn: '0115208358', name: 'AHMAD RIFAI', gender: 'L' },
  { id: 'std_9c_img_2419', nis: '2419', nisn: '0113135202', name: 'ALFINO PRASTYA PRAT', gender: 'L' },
  { id: 'std_9c_img_2420', nis: '2420', nisn: '0125070572', name: 'ALIFAH NUR AZIZA', gender: 'P' },
  { id: 'std_9c_img_2421', nis: '2421', nisn: '3129704361', name: 'AMIRIL MA\'RUF', gender: 'L' },
  { id: 'std_9c_img_2422', nis: '2422', nisn: '012806474', name: 'ANDRE TOLANI', gender: 'L' },
  { id: 'std_9c_img_2423', nis: '2423', nisn: '0116393250', name: 'ANNISA FITRI RAMADHA', gender: 'P' },
  { id: 'std_9c_img_2424', nis: '2424', nisn: '0118264779', name: 'ASIFA ANJANI', gender: 'P' },
  { id: 'std_9c_img_2425', nis: '2425', nisn: '0119732923', name: 'DIKA OVAN SYAH PUTRA', gender: 'L' },
  { id: 'std_9c_img_2426', nis: '2426', nisn: '0111464615', name: 'EFIN ABIYANO', gender: 'L' },
  { id: 'std_9c_img_2427', nis: '2427', nisn: '0126906460', name: 'FADRI MAULANA PRASE', gender: 'L' },
  { id: 'std_9c_img_2428', nis: '2428', nisn: '0118515932', name: 'FAJAR RIZKY HUSADA', gender: 'L' },
  { id: 'std_9c_img_2429', nis: '2429', nisn: '0126522704', name: 'FARIZ IFHAM ALHANAFI', gender: 'L' },
  { id: 'std_9c_img_2430', nis: '2430', nisn: '0116903486', name: 'FATHUR RIDHO', gender: 'L' },
  { id: 'std_9c_img_2431', nis: '2431', nisn: '0123727777', name: 'FELI APRILIA', gender: 'P' },
  { id: 'std_9c_img_2432', nis: '2432', nisn: '0116136486', name: 'INDI ZANUMBA FIRNAND', gender: 'P' },
  { id: 'std_9c_img_2433', nis: '2433', nisn: '0124239320', name: 'M. ADITIA RAMADANI', gender: 'L' },
  { id: 'std_9c_img_2434', nis: '2434', nisn: '0121829617', name: 'M. FIKRI ALFIANSYAH', gender: 'L' },
  { id: 'std_9c_img_2435', nis: '2435', nisn: '0116952539', name: 'M. NAWAWI', gender: 'L' },
  { id: 'std_9c_img_2436', nis: '2436', nisn: '0115391060', name: 'MEISY OLIVIA', gender: 'P' },
  { id: 'std_9c_img_2437', nis: '2437', nisn: '0129362876', name: 'MUHAMMAD KAIS SIREG', gender: 'L' },
  { id: 'std_9c_img_2438', nis: '2438', nisn: '0127309562', name: 'NANDANG PANJALU', gender: 'L' },
  { id: 'std_9c_img_2439', nis: '2439', nisn: '0125130007', name: 'NAZHIEF MUTTAQIM', gender: 'L' },
  { id: 'std_9c_img_2440', nis: '2440', nisn: '0106702564', name: 'NIKI NISTRIA SUNDARI', gender: 'P' },
  { id: 'std_9c_img_2441', nis: '2441', nisn: '117690230', name: 'NUR ROHMAN', gender: 'L' },
  { id: 'std_9c_img_2442', nis: '2442', nisn: '0116238315', name: 'NURUL AINI NIKMAH', gender: 'P' },
  { id: 'std_9c_img_2443', nis: '2443', nisn: '0125497950', name: 'PUTRI FEBI AULIA', gender: 'P' },
  { id: 'std_9c_img_2444', nis: '2444', nisn: '0113555636', name: 'SHERIN OKTARIANA', gender: 'P' },
  { id: 'std_9c_img_2445', nis: '2445', nisn: '0116846072', name: 'SILVI KUMALASARI', gender: 'P' },
  { id: 'std_9c_img_2446', nis: '2446', nisn: '0126308321', name: 'TRIA SAFIRA', gender: 'P' },
  { id: 'std_9c_img_2447', nis: '2447', nisn: '0116195699', name: 'ZASKIA ZAHRA NOZI FEL', gender: 'L' },
];

export const CLASS_9D_STUDENTS_FROM_IMAGE: Array<{
  id: string;
  nis: string;
  nisn: string;
  name: string;
  gender: 'L' | 'P';
}> = [
  { id: 'std_9d_img_2448', nis: '2448', nisn: '0114570772', name: 'ABDILLAH ZAIN', gender: 'L' },
  { id: 'std_9d_img_2449', nis: '2449', nisn: '0129116506', name: 'ABIYANTORO', gender: 'L' },
  { id: 'std_9d_img_2450', nis: '2450', nisn: '0123054834', name: 'AFGAN SAPUTRA', gender: 'L' },
  { id: 'std_9d_img_2451', nis: '2451', nisn: '01034422852', name: 'ALIFA AMELIA', gender: 'P' },
  { id: 'std_9d_img_2452', nis: '2452', nisn: '0119366803', name: 'ALIFIA SEFIANA', gender: 'P' },
  { id: 'std_9d_img_2453', nis: '2453', nisn: '0118666910', name: 'ANANDA TAUBATAN NA', gender: 'L' },
  { id: 'std_9d_img_2454', nis: '2454', nisn: '0118038389', name: 'ANJAR KIYAN WARDANI', gender: 'L' },
  { id: 'std_9d_img_2455', nis: '2455', nisn: '0129680702', name: 'DHEVAN FAIZZIN PURNO', gender: 'L' },
  { id: 'std_9d_img_2456', nis: '2456', nisn: '0111682295', name: 'DINDA ALKIA SAPUTRI', gender: 'L' },
  { id: 'std_9d_img_2457', nis: '2457', nisn: '0114901658', name: 'EFAN ABIYANSYAH', gender: 'L' },
  { id: 'std_9d_img_2458', nis: '2458', nisn: '0096211348', name: 'ELSI YULIYANA', gender: 'P' },
  { id: 'std_9d_img_2459', nis: '2459', nisn: '0109583265', name: 'HAVIJA', gender: 'P' },
  { id: 'std_9d_img_2460', nis: '2460', nisn: '0117497024', name: 'M. SAHRUL KAMAL', gender: 'L' },
  { id: 'std_9d_img_2461', nis: '2461', nisn: '3.125E+09', name: 'MASYKUR MADANI', gender: 'L' },
  { id: 'std_9d_img_2462', nis: '2462', nisn: '0129622040', name: 'MAULANA RIMBA AL IQB', gender: 'L' },
  { id: 'std_9d_img_2463', nis: '2463', nisn: '0127394506', name: 'MUHAMAD RAAFI NUR W', gender: 'L' },
  { id: 'std_9d_img_2464', nis: '2464', nisn: '0125751441', name: 'MUHAMMAD FAQIH', gender: 'L' },
  { id: 'std_9d_img_2465', nis: '2465', nisn: '0114418927', name: 'MUHAMMAD RAHES NU', gender: 'L' },
  { id: 'std_9d_img_2466', nis: '2466', nisn: '0125335089', name: 'NADELLA VALENZA FAB', gender: 'P' },
  { id: 'std_9d_img_2467', nis: '2467', nisn: '3123350353', name: 'NASYA DEA PRATIWI', gender: 'P' },
  { id: 'std_9d_img_2468', nis: '2468', nisn: '0112876343', name: 'NATASYA AMELIA PUTR', gender: 'P' },
  { id: 'std_9d_img_2469', nis: '2469', nisn: '0114736649', name: 'NUR HAFID TULLOH', gender: 'L' },
  { id: 'std_9d_img_2470', nis: '2470', nisn: '0124905308', name: 'RADIT AFANSA PRASET', gender: 'L' },
  { id: 'std_9d_img_2471', nis: '2471', nisn: '3116669748', name: 'REVA NOVITASARI', gender: 'P' },
  { id: 'std_9d_img_2472', nis: '2472', nisn: '0118879418', name: 'RISKI SAPUTRA', gender: 'L' },
  { id: 'std_9d_img_2473', nis: '2473', nisn: '0119483575', name: 'RISKI YANI', gender: 'P' },
  { id: 'std_9d_img_2474', nis: '2474', nisn: '0117055340', name: 'RIZKI AMORA', gender: 'P' },
  { id: 'std_9d_img_2475', nis: '2475', nisn: '0111865815', name: 'SELA MUZAHROTUN NI\'M', gender: 'P' },
  { id: 'std_9d_img_2476', nis: '2476', nisn: '0116814752', name: 'SHEVI NOVALIA', gender: 'P' },
  { id: 'std_9d_img_2477', nis: '2477', nisn: '0117017723', name: 'TEGAR DUL ROHMAN', gender: 'L' },
  { id: 'std_9d_img_2478', nis: '2478', nisn: '0115039355', name: 'WALDI IRAWAN', gender: 'L' },
  { id: 'std_9d_img_2479', nis: '2479', nisn: '0121219002', name: 'YUDA FEBRIYANSAH', gender: 'L' },
];

export async function seedSampleSchoolData(params: {
  adminUid: string;
  adminName: string;
  adminEmail: string;
  teacherId: string;
}): Promise<void> {
  const today = todayIsoDate();
  const todayDay = getIndonesianDayName(today);
  const altDay: DayName = todayDay === 'Senin' ? 'Selasa' : 'Senin';
  const thirdDay: DayName = todayDay === 'Rabu' ? 'Kamis' : 'Rabu';

  // ---------------------------------------------------------------------------
  // BATCH 1: Core Master Parents (schoolSettings, teachers, classes, subjects)
  // ---------------------------------------------------------------------------
  try {
    const b1 = writeBatch(db);

    b1.set(doc(db, 'schoolSettings', 'default'), {
      id: 'default',
      schoolId: SCHOOL_ID,
      schoolName: 'SMP Negeri 1 Nusantara',
      academicYear: '2026/2027',
      semester: 'Ganjil',
      principalName: 'Drs. Hendra Wijaya, M.Pd.',
      principalNip: '19710412 199802 1 003',
      weightFormatif: 20,
      weightLatihan: 15,
      weightUH: 25,
      weightSTS: 20,
      weightSAS: 20,
      periods: DEFAULT_PERIODS,
      governmentName: 'PEMERINTAH KABUPATEN PRINGSEWU',
      departmentName: 'DINAS PENDIDIKAN DAN KEBUDAYAAN',
      npsn: '10810278',
      nss: '201120623099',
      schoolEmail: 'smpnduaambarawa@gmail.com',
      schoolAddress: 'Jl Soekarno Hatta No 1 Sumbersari Kresnomulyo Ambarawa Kode Pos 35376',
      updatedAt: serverTimestamp(),
    });

    const subjects = [
      { id: 'subj_mtk', code: 'MTK', name: 'Matematika', kkm: 75, hoursPerWeek: 5 },
      { id: 'subj_ind', code: 'BIN', name: 'Bahasa Indonesia', kkm: 75, hoursPerWeek: 6 },
      { id: 'subj_ipa', code: 'IPA', name: 'Ilmu Pengetahuan Alam', kkm: 75, hoursPerWeek: 5 },
      { id: 'subj_ips', code: 'IPS', name: 'Ilmu Pengetahuan Sosial', kkm: 75, hoursPerWeek: 4 },
      { id: 'subj_ing', code: 'BIG', name: 'Bahasa Inggris', kkm: 75, hoursPerWeek: 4 },
    ];
    for (const s of subjects) {
      b1.set(doc(db, 'subjects', s.id), {
        ...s,
        schoolId: SCHOOL_ID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const teachers = [
      {
        id: params.teacherId,
        name: params.adminName || 'ISTANTO, S.Pd.',
        nip: '19860514 201001 1 008',
        role: 'admin',
        subjectIds: ['subj_mtk', 'subj_ipa'],
        status: 'aktif',
        uid: params.adminUid,
      },
      {
        id: 'tch_siti',
        name: 'Siti Aminah, S.Pd.',
        nip: '19890321 201402 2 004',
        role: 'guru',
        subjectIds: ['subj_ind'],
        status: 'aktif',
        uid: '',
      },
      {
        id: 'tch_budi',
        name: 'Budi Santoso, M.Pd.',
        nip: '19821109 200901 1 011',
        role: 'guru',
        subjectIds: ['subj_ipa', 'subj_ips'],
        status: 'aktif',
        uid: '',
      },
    ];
    for (const t of teachers) {
      b1.set(doc(db, 'teachers', t.id), {
        ...t,
        schoolId: SCHOOL_ID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const classes = [
      { id: 'cls_7a', name: '7A', grade: 7, homeroomTeacherName: params.adminName || 'ISTANTO, S.Pd.' },
      { id: 'cls_7b', name: '7B', grade: 7, homeroomTeacherName: 'Siti Aminah, S.Pd.' },
      { id: 'cls_7c', name: '7C', grade: 7, homeroomTeacherName: 'Budi Santoso, M.Pd.' },
      { id: 'cls_8a', name: '8A', grade: 8, homeroomTeacherName: 'Dewi Lestari, S.Pd.' },
      { id: 'cls_8b', name: '8B', grade: 8, homeroomTeacherName: 'Agus Setiawan, S.Pd.' },
      { id: 'cls_8c', name: '8C', grade: 8, homeroomTeacherName: 'Wali Kelas 8C' },
      { id: 'cls_9a', name: '9A', grade: 9, homeroomTeacherName: 'Rina Marlina, M.Pd.' },
      { id: 'cls_9c', name: '9C', grade: 9, homeroomTeacherName: 'Wali Kelas 9C' },
      { id: 'cls_9d', name: '9D', grade: 9, homeroomTeacherName: 'Wali Kelas 9D' },
    ];
    for (const c of classes) {
      b1.set(doc(db, 'classes', c.id), {
        ...c,
        schoolId: SCHOOL_ID,
        academicYear: '2026/2027',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await b1.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seed_batch_1');
  }

  // ---------------------------------------------------------------------------
  // BATCH 2: Dependent Master Data (students, schedules, events, curriculumItems, bindings)
  // ---------------------------------------------------------------------------
  const students7A = [
    { id: 'std_7a_01', nis: '2607001', nisn: '0137578501', name: 'Aditya Pratama', gender: 'L' },
    { id: 'std_7a_02', nis: '2607002', nisn: '0137533472', name: 'Aisyah Putri Rahmawati', gender: 'P' },
    { id: 'std_7a_03', nis: '2607003', nisn: '0132391483', name: 'Bagas Kurniawan', gender: 'L' },
    { id: 'std_7a_04', nis: '2607004', nisn: '0134306444', name: 'Citra Dewi Anggraini', gender: 'P' },
    { id: 'std_7a_05', nis: '2607005', nisn: '0135659185', name: 'Dimas Saputra', gender: 'L' },
    { id: 'std_7a_06', nis: '2607006', nisn: '0136216706', name: 'Farah Nabila Azzahra', gender: 'P' },
    { id: 'std_7a_07', nis: '2607007', nisn: '0132844077', name: 'Gilang Ramadhan', gender: 'L' },
    { id: 'std_7a_08', nis: '2607008', nisn: '0136320688', name: 'Hana Permata Sari', gender: 'P' },
  ];

  const students7B = [
    { id: 'std_7b_01', nis: '2607101', nisn: '0137231221', name: 'Irfan Hakim Nugroho', gender: 'L' },
    { id: 'std_7b_02', nis: '2607102', nisn: '0132632802', name: 'Kayla Maharani', gender: 'P' },
    { id: 'std_7b_03', nis: '2607103', nisn: '0139097973', name: 'Lutfi Firdaus', gender: 'L' },
    { id: 'std_7b_04', nis: '2607104', nisn: '0136791984', name: 'Nadia Kusuma Wardani', gender: 'P' },
    { id: 'std_7b_05', nis: '2607105', nisn: '0135639575', name: 'Raka Mahendra', gender: 'L' },
    { id: 'std_7b_06', nis: '2607106', nisn: '0137881846', name: 'Salsabila Azalia', gender: 'P' },
  ];



  try {
    const b2 = writeBatch(db);

    for (const st of students7A) {
      b2.set(doc(db, 'students', st.id), {
        ...st,
        schoolId: SCHOOL_ID,
        classId: 'cls_7a',
        className: '7A',
        status: 'aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const st of students7B) {
      b2.set(doc(db, 'students', st.id), {
        ...st,
        schoolId: SCHOOL_ID,
        classId: 'cls_7b',
        className: '7B',
        status: 'aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const st of CLASS_8A_STUDENTS_FROM_IMAGE) {
      b2.set(doc(db, 'students', st.id), {
        ...st,
        schoolId: SCHOOL_ID,
        classId: 'cls_8a',
        className: '8A',
        status: 'aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const st of CLASS_8B_STUDENTS_FROM_IMAGE) {
      b2.set(doc(db, 'students', st.id), {
        ...st,
        schoolId: SCHOOL_ID,
        classId: 'cls_8b',
        className: '8B',
        status: 'aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const st of CLASS_8C_STUDENTS_FROM_IMAGE) {
      b2.set(doc(db, 'students', st.id), {
        ...st,
        schoolId: SCHOOL_ID,
        classId: 'cls_8c',
        className: '8C',
        status: 'aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const st of CLASS_9C_STUDENTS_FROM_IMAGE) {
      b2.set(doc(db, 'students', st.id), {
        ...st,
        schoolId: SCHOOL_ID,
        classId: 'cls_9c',
        className: '9C',
        status: 'aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const st of CLASS_9D_STUDENTS_FROM_IMAGE) {
      b2.set(doc(db, 'students', st.id), {
        ...st,
        schoolId: SCHOOL_ID,
        classId: 'cls_9d',
        className: '9D',
        status: 'aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const teacherDisplay = params.adminName || 'ISTANTO, S.Pd.';
    const schedules = [
      {
        id: 'sch_01',
        teacherId: params.teacherId,
        teacherName: teacherDisplay,
        day: todayDay,
        periodSlot: 1,
        timeRange: '07:00 - 07:40',
        subjectId: 'subj_mtk',
        subjectName: 'Matematika',
        classId: 'cls_7a',
        className: '7A',
        room: '7A',
      },
      {
        id: 'sch_02',
        teacherId: params.teacherId,
        teacherName: teacherDisplay,
        day: todayDay,
        periodSlot: 3,
        timeRange: '08:20 - 09:00',
        subjectId: 'subj_mtk',
        subjectName: 'Matematika',
        classId: 'cls_7b',
        className: '7B',
        room: '7B',
      },
      {
        id: 'sch_03',
        teacherId: params.teacherId,
        teacherName: teacherDisplay,
        day: altDay,
        periodSlot: 2,
        timeRange: '07:40 - 08:20',
        subjectId: 'subj_mtk',
        subjectName: 'Matematika',
        classId: 'cls_8a',
        className: '8A',
        room: '8A',
      },
      {
        id: 'sch_04',
        teacherId: params.teacherId,
        teacherName: teacherDisplay,
        day: thirdDay,
        periodSlot: 4,
        timeRange: '09:20 - 10:00',
        subjectId: 'subj_mtk',
        subjectName: 'Matematika',
        classId: 'cls_7a',
        className: '7A',
        room: '7A',
      },
      {
        id: 'sch_05',
        teacherId: 'tch_siti',
        teacherName: 'Siti Aminah, S.Pd.',
        day: todayDay,
        periodSlot: 2,
        timeRange: '07:40 - 08:20',
        subjectId: 'subj_ind',
        subjectName: 'Bahasa Indonesia',
        classId: 'cls_7a',
        className: '7A',
        room: '7A',
      },
      {
        id: 'sch_06',
        teacherId: 'tch_budi',
        teacherName: 'Budi Santoso, M.Pd.',
        day: altDay,
        periodSlot: 4,
        timeRange: '09:20 - 10:00',
        subjectId: 'subj_ipa',
        subjectName: 'Ilmu Pengetahuan Alam',
        classId: 'cls_7a',
        className: '7A',
        room: 'Lab IPA',
      },
    ];
    for (const sch of schedules) {
      b2.set(doc(db, 'schedules', sch.id), {
        ...sch,
        schoolId: SCHOOL_ID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const events = [
      {
        id: 'evt_01',
        title: 'Hari Pertama Semester Ganjil TA 2026/2027',
        date: '2026-07-13',
        endDate: '2026-07-15',
        category: 'efektif',
        description: 'Masa pengenalan lingkungan sekolah (MPLS) kelas 7 dan awal pembelajaran efektif.',
      },
      {
        id: 'evt_02',
        title: 'Sumatif Tengah Semester (STS) Ganjil',
        date: '2026-09-21',
        endDate: '2026-09-26',
        category: 'ujian',
        description: 'Pelaksanaan asesmen sumatif tengah semester seluruh tingkat kelas 7, 8, dan 9.',
      },
      {
        id: 'evt_03',
        title: 'Sumatif Akhir Semester (SAS) Ganjil',
        date: '2026-12-07',
        endDate: '2026-12-12',
        category: 'ujian',
        description: 'Ujian akhir semester ganjil berbasis paperless dan praktik mata pelajaran.',
      },
      {
        id: 'evt_04',
        title: 'Pembagian Rapor Semester Ganjil',
        date: '2026-12-19',
        endDate: '2026-12-19',
        category: 'kegiatan',
        description: 'Penyerahan buku laporan hasil belajar siswa kepada orang tua/wali.',
      },
    ];
    for (const ev of events) {
      b2.set(doc(db, 'academicEvents', ev.id), {
        ...ev,
        schoolId: SCHOOL_ID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const curriculumNodes = [
      // Bab 1 Matematika Kelas 7
      { id: 'cur_mtk_b1', subjectId: 'subj_mtk', grade: 7, level: 'bab', parentId: '', code: 'Bab 1', title: 'Bilangan Bulat & Pecahan', order: 1 },
      { id: 'cur_mtk_b1_s1', subjectId: 'subj_mtk', grade: 7, level: 'sub_bab', parentId: 'cur_mtk_b1', code: '1.1', title: 'Operasi Hitung Bilangan Bulat', order: 1 },
      { id: 'cur_mtk_b1_s1_p1', subjectId: 'subj_mtk', grade: 7, level: 'sub_sub_bab', parentId: 'cur_mtk_b1_s1', code: '1.1.1', title: 'Membandingkan & Mengurutkan Bilangan Bulat pada Garis Bilangan', order: 1 },
      { id: 'cur_mtk_b1_s1_p2', subjectId: 'subj_mtk', grade: 7, level: 'sub_sub_bab', parentId: 'cur_mtk_b1_s1', code: '1.1.2', title: 'Penjumlahan dan Pengurangan Bilangan Bulat Kontekstual', order: 2 },
      { id: 'cur_mtk_b1_s1_p3', subjectId: 'subj_mtk', grade: 7, level: 'sub_sub_bab', parentId: 'cur_mtk_b1_s1', code: '1.1.3', title: 'Perkalian, Pembagian, dan Operasi Hitung Campuran', order: 3 },

      { id: 'cur_mtk_b1_s2', subjectId: 'subj_mtk', grade: 7, level: 'sub_bab', parentId: 'cur_mtk_b1', code: '1.2', title: 'Bilangan Rasional & Pecahan', order: 2 },
      { id: 'cur_mtk_b1_s2_p1', subjectId: 'subj_mtk', grade: 7, level: 'sub_sub_bab', parentId: 'cur_mtk_b1_s2', code: '1.2.1', title: 'Konversi Bentuk Pecahan, Desimal, dan Persen', order: 1 },
      { id: 'cur_mtk_b1_s2_p2', subjectId: 'subj_mtk', grade: 7, level: 'sub_sub_bab', parentId: 'cur_mtk_b1_s2', code: '1.2.2', title: 'Operasi Hitung Pecahan dalam Soal Cerita Sehari-hari', order: 2 },

      // Bab 2 Matematika Kelas 7
      { id: 'cur_mtk_b2', subjectId: 'subj_mtk', grade: 7, level: 'bab', parentId: '', code: 'Bab 2', title: 'Bentuk Aljabar', order: 2 },
      { id: 'cur_mtk_b2_s1', subjectId: 'subj_mtk', grade: 7, level: 'sub_bab', parentId: 'cur_mtk_b2', code: '2.1', title: 'Unsur & Penyederhanaan Bentuk Aljabar', order: 1 },
      { id: 'cur_mtk_b2_s1_p1', subjectId: 'subj_mtk', grade: 7, level: 'sub_sub_bab', parentId: 'cur_mtk_b2_s1', code: '2.1.1', title: 'Mengidentifikasi Variabel, Koefisien, Konstanta, dan Suku Sejenis', order: 1 },
      { id: 'cur_mtk_b2_s1_p2', subjectId: 'subj_mtk', grade: 7, level: 'sub_sub_bab', parentId: 'cur_mtk_b2_s1', code: '2.1.2', title: 'Sifat Komutatif, Asosiatif, dan Distributif pada Bentuk Aljabar', order: 2 },

      { id: 'cur_mtk_b2_s2', subjectId: 'subj_mtk', grade: 7, level: 'sub_bab', parentId: 'cur_mtk_b2', code: '2.2', title: 'Pemodelan Masalah dengan Aljabar', order: 2 },
      { id: 'cur_mtk_b2_s2_p1', subjectId: 'subj_mtk', grade: 7, level: 'sub_sub_bab', parentId: 'cur_mtk_b2_s2', code: '2.2.1', title: 'Menyusun Kalimat Matematika dari Masalah Kontekstual', order: 1 },

      // Bab 1 Matematika Kelas 8
      { id: 'cur_mtk8_b1', subjectId: 'subj_mtk', grade: 8, level: 'bab', parentId: '', code: 'Bab 1', title: 'Teorema Pythagoras', order: 1 },
      { id: 'cur_mtk8_b1_s1', subjectId: 'subj_mtk', grade: 8, level: 'sub_bab', parentId: 'cur_mtk8_b1', code: '1.1', title: 'Pembuktian & Tripel Pythagoras', order: 1 },
      { id: 'cur_mtk8_b1_s1_p1', subjectId: 'subj_mtk', grade: 8, level: 'sub_sub_bab', parentId: 'cur_mtk8_b1_s1', code: '1.1.1', title: 'Menemukan Hubungan Sisi Segitiga Siku-Siku', order: 1 },
      { id: 'cur_mtk8_b1_s1_p2', subjectId: 'subj_mtk', grade: 8, level: 'sub_sub_bab', parentId: 'cur_mtk8_b1_s1', code: '1.1.2', title: 'Menentukan Jenis Segitiga dan Tripel Pythagoras', order: 2 },
    ];
    for (const node of curriculumNodes) {
      b2.set(doc(db, 'curriculumItems', node.id), {
        ...node,
        schoolId: SCHOOL_ID,
        createdByUid: params.adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    b2.set(doc(db, 'teacherBindings', 'bind_admin_default'), {
      id: 'bind_admin_default',
      email: params.adminEmail.toLowerCase(),
      teacherId: params.teacherId,
      role: 'admin',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await b2.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seed_batch_2');
  }

  // ---------------------------------------------------------------------------
  // BATCH 3: Sample Operational Records (Progress, Journals, Attendance, Formative, Grades)
  // ---------------------------------------------------------------------------
  try {
    const b3 = writeBatch(db);
    const teacherDisplay = params.adminName || 'ISTANTO, S.Pd.';

    const completed7A = [
      'cur_mtk_b1_s1_p1',
      'cur_mtk_b1_s1_p2',
      'cur_mtk_b1_s1_p3',
      'cur_mtk_b1_s2_p1',
    ];
    for (const itemId of completed7A) {
      const pid = `cls_7a_subj_mtk_${itemId}`;
      b3.set(doc(db, 'curriculumProgress', pid), {
        id: pid,
        schoolId: SCHOOL_ID,
        classId: 'cls_7a',
        subjectId: 'subj_mtk',
        itemId,
        completed: true,
        completedDate: today,
        notes: 'Tuntas dibahas beserta latihan kelompok.',
        teacherId: params.teacherId,
        updatedByUid: params.adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const completed7B = ['cur_mtk_b1_s1_p1', 'cur_mtk_b1_s1_p2'];
    for (const itemId of completed7B) {
      const pid = `cls_7b_subj_mtk_${itemId}`;
      b3.set(doc(db, 'curriculumProgress', pid), {
        id: pid,
        schoolId: SCHOOL_ID,
        classId: 'cls_7b',
        subjectId: 'subj_mtk',
        itemId,
        completed: true,
        completedDate: today,
        notes: 'Sudah selesai disampaikan di kelas 7B.',
        teacherId: params.teacherId,
        updatedByUid: params.adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    b3.set(doc(db, 'journals', 'jrn_sample_01'), {
      id: 'jrn_sample_01',
      schoolId: SCHOOL_ID,
      date: today,
      day: todayDay,
      periodSlot: 1,
      classId: 'cls_7a',
      className: '7A',
      subjectId: 'subj_mtk',
      subjectName: 'Matematika',
      teacherId: params.teacherId,
      teacherName: teacherDisplay,
      authorUid: params.adminUid,
      curriculumItemId: 'cur_mtk_b1_s2_p1',
      topic: '1.2.1 Konversi Bentuk Pecahan, Desimal, dan Persen',
      reflection: 'Sebagian besar siswa sudah memahami konversi pecahan ke persen. Perlu penguatan tambahan pada pecahan campuran berulang di pertemuan berikutnya.',
      status: 'terlaksana',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const attId = `${today}_cls_7a_subj_mtk_1`;
    b3.set(doc(db, 'attendanceRecords', attId), {
      id: attId,
      schoolId: SCHOOL_ID,
      date: today,
      classId: 'cls_7a',
      className: '7A',
      subjectId: 'subj_mtk',
      subjectName: 'Matematika',
      periodSlot: 1,
      teacherId: params.teacherId,
      teacherName: teacherDisplay,
      authorUid: params.adminUid,
      totalPresent: 7,
      totalSick: 1,
      totalPermit: 0,
      totalAbsent: 0,
      totalStudents: students7A.length,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    for (let i = 0; i < students7A.length; i++) {
      const st = students7A[i];
      b3.set(doc(db, 'attendanceRecords', attId, 'entries', st.id), {
        studentId: st.id,
        studentName: st.name,
        nis: st.nis,
        status: i === 2 ? 'S' : 'H',
        note: i === 2 ? 'Surat keterangan orang tua' : '',
        authorUid: params.adminUid,
        updatedAt: serverTimestamp(),
      });
    }

    const formId = `frm_${today}_cls_7a_subj_mtk`;
    b3.set(doc(db, 'formativeSessions', formId), {
      id: formId,
      schoolId: SCHOOL_ID,
      date: today,
      classId: 'cls_7a',
      className: '7A',
      subjectId: 'subj_mtk',
      subjectName: 'Matematika',
      topic: 'Diskusi Kelompok Konversi Pecahan & Desimal',
      teacherId: params.teacherId,
      authorUid: params.adminUid,
      averageScore: 85,
      participantCount: students7A.length,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    for (let i = 0; i < students7A.length; i++) {
      const st = students7A[i];
      const ask = i % 2 === 0;
      const ans = i % 3 !== 0;
      const op = i % 2 === 0;
      const score = 70 + ((ask ? 10 : 0) + (ans ? 10 : 0) + (op ? 10 : 0));
      b3.set(doc(db, 'formativeSessions', formId, 'entries', st.id), {
        studentId: st.id,
        studentName: st.name,
        nis: st.nis,
        askQuestion: ask,
        answerQuestion: ans,
        expressOpinion: op,
        groupCollab: true,
        completeTask: true,
        score,
        note: score >= 90 ? 'Aktif memandu diskusi kelompok' : 'Mengikuti instruksi dengan baik',
        authorUid: params.adminUid,
        updatedAt: serverTimestamp(),
      });

      const gradeId = `cls_7a_subj_mtk_${st.id}`;
      const l1 = 80 + (i % 5) * 3;
      const l2 = 78 + (i % 4) * 4;
      const uh1 = 76 + (i % 6) * 3;
      const sts = 80 + (i % 4) * 4;
      const sas = 82 + (i % 5) * 3;
      const avgL = (l1 + l2) / 2;
      const finalScore =
        Math.round(
          ((score * 20 + avgL * 15 + uh1 * 25 + sts * 20 + sas * 20) / 100) * 100
        ) / 100;
      b3.set(doc(db, 'studentGrades', gradeId), {
        id: gradeId,
        schoolId: SCHOOL_ID,
        classId: 'cls_7a',
        className: '7A',
        subjectId: 'subj_mtk',
        subjectName: 'Matematika',
        studentId: st.id,
        studentName: st.name,
        nis: st.nis,
        teacherId: params.teacherId,
        authorUid: params.adminUid,
        latihanScores: [l1, l2],
        uhScores: [uh1],
        formatifScore: score,
        stsScore: sts,
        sasScore: sas,
        finalScore,
        notes: finalScore >= 85 ? 'Capaian sangat baik' : 'Tuntas sesuai KKM',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await b3.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seed_batch_3');
  }
}
