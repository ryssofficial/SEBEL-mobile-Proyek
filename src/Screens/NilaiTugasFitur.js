// src/Screens/NilaiTugasFitur.js
import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
    View,
    Text,
    FlatList,
    StyleSheet,
    ActivityIndicator,
    TouchableOpacity,
    TextInput,
    Alert,
    RefreshControl,
    SafeAreaView,
    StatusBar,
    ScrollView,
    Modal,
    KeyboardAvoidingView,
    Platform,
    Linking,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { NilaiTugasResponse } from '../API/MuadzResponse/NilaiTugasResponse';

// ─────────────────────────────────────────────
// HappyHues Token
// ─────────────────────────────────────────────
const T = {
    main:      '#fffffe',
    highlight: '#ff8906',
    secondary: '#f25f4c',
    tertiary:  '#e8d5b7',
    stroke:    '#0f0e17',
    paragraph: '#2a2a2a',
};

const BORDER = 3;
const SHADOW = 4;

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
const formatTanggal = (isoString) => {
    if (!isoString) return '-';
    return new Date(isoString).toLocaleString('id-ID', {
        day: 'numeric', month: 'long', year: 'numeric',
    });
};

const formatBytes = (bytes) => {
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const getNilaiBadgeStyle = (nilai) => {
    if (nilai === null || nilai === undefined) return { bg: '#f0f0f0', color: T.stroke };
    if (nilai >= 85) return { bg: '#d4f5d4', color: '#1a6b1a' };
    if (nilai >= 70) return { bg: '#fff3cd', color: '#856404' };
    return { bg: '#ffd6d6', color: '#8b0000' };
};

const getFileIcon = (mimeType) => {
    if (!mimeType) return '📎';
    if (mimeType === 'application/pdf') return '📄';
    if (mimeType.startsWith('image/')) return '🖼️';
    if (mimeType.includes('word')) return '📝';
    if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return '📊';
    if (mimeType === 'application/zip') return '🗜️';
    return '📎';
};

const TODAY = new Date().toISOString().split('T')[0];

// ─────────────────────────────────────────────
// Loading Skeleton
// ─────────────────────────────────────────────
const LoadingSkeleton = () => (
    <View>
        {[1, 2, 3].map((i) => (
            <View key={i} style={[styles.skeletonCard, { opacity: 1 - i * 0.2 }]} />
        ))}
    </View>
);

// ─────────────────────────────────────────────
// Empty State
// ─────────────────────────────────────────────
const EmptyState = ({ message = 'Tidak ada data.' }) => (
    <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>📋</Text>
        <Text style={styles.emptyText}>{message.toUpperCase()}</Text>
    </View>
);

// ─────────────────────────────────────────────
// Stat Card
// ─────────────────────────────────────────────
const StatCard = ({ icon, value, label, color }) => (
    <View style={[styles.statCard, { backgroundColor: color }]}>
        <Text style={styles.statIcon}>{icon}</Text>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label.toUpperCase()}</Text>
    </View>
);

// ─────────────────────────────────────────────
// FileTugasList — Daftar file per nilai tugas
// ─────────────────────────────────────────────
const FileTugasList = ({ idNilai, canDelete = false, onFileDeleted, onRefreshTrigger }) => {
    const [files, setFiles]   = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchFiles = useCallback(async () => {
        setLoading(true);
        try {
            const res = await NilaiTugasResponse.getFiles(idNilai);
            const arr = Array.isArray(res) ? res : (res?.data ?? []);
            setFiles(arr);
        } catch {
            setFiles([]);
        } finally {
            setLoading(false);
        }
    }, [idNilai]);

    useEffect(() => { fetchFiles(); }, [fetchFiles, onRefreshTrigger]);

    const handleDelete = (idFile) => {
        Alert.alert('Hapus File', 'Yakin ingin menghapus file ini?', [
            { text: 'Batal', style: 'cancel' },
            {
                text: 'Hapus', style: 'destructive',
                onPress: async () => {
                    try {
                        await NilaiTugasResponse.deleteFile(idNilai, idFile);
                        setFiles((prev) => prev.filter((f) => f.idFile !== idFile));
                        if (onFileDeleted) onFileDeleted();
                    } catch {
                        Alert.alert('Error', 'Gagal menghapus file.');
                    }
                },
            },
        ]);
    };

    const handleView = (idFile) => {
        const url = NilaiTugasResponse.getFileUrl(idNilai, idFile);
        Linking.openURL(url).catch(() =>
            Alert.alert('Gagal', 'Tidak dapat membuka file.')
        );
    };

    if (loading) return (
        <Text style={styles.fileLoadingText}>Memuat file...</Text>
    );

    if (files.length === 0) return (
        <Text style={styles.fileEmptyText}>⚠️ Belum ada file dikirim</Text>
    );

    return (
        <View>
            {files.map((f) => (
                <View key={f.idFile} style={styles.fileRow}>
                    <Text style={styles.fileIcon}>{getFileIcon(f.tipeFile)}</Text>
                    <View style={styles.fileInfo}>
                        <Text style={styles.fileName} numberOfLines={1}>{f.namaFile}</Text>
                        <Text style={styles.fileSize}>{formatBytes(f.ukuranFile)}</Text>
                    </View>
                    <TouchableOpacity
                        style={styles.fileViewBtn}
                        onPress={() => handleView(f.idFile)}
                    >
                        <Text style={styles.fileViewBtnText}>👁️</Text>
                    </TouchableOpacity>
                    {canDelete && (
                        <TouchableOpacity
                            style={styles.fileDeleteBtn}
                            onPress={() => handleDelete(f.idFile)}
                        >
                            <Text style={styles.fileDeleteBtnText}>🗑️</Text>
                        </TouchableOpacity>
                    )}
                </View>
            ))}
        </View>
    );
};

// ─────────────────────────────────────────────
// UploadFileTugas
// ─────────────────────────────────────────────
const UploadFileTugas = ({ idNilai, onUploaded }) => {
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress]   = useState(0);
    const [error, setError]         = useState('');

    const handlePick = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: '*/*',
                copyToCacheDirectory: true,
            });
            if (result.canceled) return;
            const file = result.assets?.[0];
            if (!file) return;

            setError('');
            setUploading(true);
            setProgress(0);

            await NilaiTugasResponse.uploadFile(idNilai, {
                uri:      file.uri,
                name:     file.name,
                mimeType: file.mimeType ?? 'application/octet-stream',
            }, setProgress);

            if (onUploaded) onUploaded();
        } catch (e) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Gagal mengupload file.');
        } finally {
            setUploading(false);
            setProgress(0);
        }
    };

    return (
        <View style={styles.uploadContainer}>
            {error ? (
                <View style={styles.uploadError}>
                    <Text style={styles.uploadErrorText}>⚠️ {error}</Text>
                </View>
            ) : null}

            <TouchableOpacity
                style={[styles.uploadDropZone, { opacity: uploading ? 0.6 : 1 }]}
                onPress={!uploading ? handlePick : undefined}
                disabled={uploading}
            >
                {uploading ? (
                    <View style={{ alignItems: 'center', gap: 8 }}>
                        <Text style={styles.uploadDropText}>⏫ Mengupload... {progress}%</Text>
                        <View style={styles.progressTrack}>
                            <View style={[styles.progressFill, { width: `${progress}%` }]} />
                        </View>
                    </View>
                ) : (
                    <View style={{ alignItems: 'center', gap: 6 }}>
                        <Text style={{ fontSize: 28 }}>📁</Text>
                        <Text style={styles.uploadDropText}>KETUK UNTUK PILIH FILE</Text>
                        <Text style={styles.uploadDropSub}>PDF, Word, Excel, Gambar, ZIP — maks. 10 MB</Text>
                    </View>
                )}
            </TouchableOpacity>
        </View>
    );
};

// ─────────────────────────────────────────────
// NilaiTugasItem (Guru) — Card dengan expand panel file
// ─────────────────────────────────────────────
const NilaiTugasItemGuru = ({ item, onDelete, onEditNilai }) => {
    const [showFiles, setShowFiles]     = useState(false);
    const [fileCount, setFileCount]     = useState(null);
    const [fileRefresh, setFileRefresh] = useState(0);
    const badge     = getNilaiBadgeStyle(item.nilai);
    const namaSiswa = item.siswa?.namaSiswa ?? item.namaSiswa ?? '-';
    const nisSiswa  = item.siswa?.nisSiswa  ?? item.nisSiswa  ?? '-';

    useEffect(() => {
        NilaiTugasResponse.getFiles(item.idNilai)
            .then((res) => {
                const arr = Array.isArray(res) ? res : (res?.data ?? []);
                setFileCount(arr.length);
            })
            .catch(() => setFileCount(0));
    }, [item.idNilai, fileRefresh]);

    const handleDelete = () => {
        Alert.alert(
            'Hapus Nilai Tugas',
            'Data nilai dan semua file terkait akan ikut terhapus. Lanjutkan?',
            [
                { text: 'Batal', style: 'cancel' },
                { text: 'Hapus', style: 'destructive', onPress: () => onDelete(item.idNilai) },
            ]
        );
    };

    return (
        <View style={styles.card}>
            {/* Baris utama */}
            <View style={styles.cardRow}>
                {/* Badge Nilai */}
                <View style={[styles.nilaiBadge, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.nilaiText, { color: badge.color }]}>
                        {item.nilai ?? '-'}
                    </Text>
                </View>

                {/* Konten */}
                <View style={styles.cardInfo}>
                    <View style={styles.cardHeaderRow}>
                        <Text style={styles.cardTugasKe}>TUGAS KE-{item.tugasKe}</Text>
                        <Text style={styles.cardDate}>📅 {formatTanggal(item.tanggalInput)}</Text>
                    </View>
                    <Text style={styles.cardMeta}>👤 {namaSiswa}</Text>
                    <Text style={styles.cardMeta}>🪪 NIS: {nisSiswa}</Text>

                    {fileCount !== null && fileCount > 0 && (
                        <TouchableOpacity
                            style={[styles.fileToggleBtn, showFiles && styles.fileToggleBtnActive]}
                            onPress={() => setShowFiles((v) => !v)}
                        >
                            <Text style={styles.fileToggleBtnText}>
                                📎 {fileCount} FILE {showFiles ? '▲ SEMBUNYIKAN' : '▼ LIHAT'}
                            </Text>
                        </TouchableOpacity>
                    )}
                    {fileCount === 0 && (
                        <Text style={styles.noFileText}>⚠️ Belum ada file dikirim</Text>
                    )}
                </View>
            </View>

            {/* Aksi Guru */}
            <View style={styles.cardActions}>
                <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() => onEditNilai(item)}
                >
                    <Text style={styles.editBtnText}>✏️ BERI NILAI</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
                    <Text style={styles.deleteBtnText}>🗑️ HAPUS</Text>
                </TouchableOpacity>
            </View>

            {/* Panel File */}
            {showFiles && (
                <View style={styles.filePanelGuru}>
                    <Text style={styles.filePanelTitle}>📎 FILE YANG DIKUMPULKAN SISWA</Text>
                    <FileTugasList
                        idNilai={item.idNilai}
                        canDelete={true}
                        onRefreshTrigger={fileRefresh}
                        onFileDeleted={() => {
                            setFileCount((c) => Math.max(0, (c ?? 1) - 1));
                            setFileRefresh((v) => v + 1);
                        }}
                    />
                </View>
            )}
        </View>
    );
};

// ─────────────────────────────────────────────
// Modal Edit Nilai (Guru)
// ─────────────────────────────────────────────
const ModalEditNilai = ({ visible, item, onSave, onClose }) => {
    const [nilai, setNilai]     = useState('');
    const [saving, setSaving]   = useState(false);
    const namaSiswa = item?.siswa?.namaSiswa ?? item?.namaSiswa ?? '-';

    useEffect(() => {
        if (item) setNilai(String(item.nilai ?? ''));
        else setNilai('');
    }, [item, visible]);

    const handleSave = async () => {
        const parsed = parseInt(nilai, 10);
        if (isNaN(parsed) || parsed < 0 || parsed > 100) {
            Alert.alert('Validasi', 'Nilai harus antara 0–100.');
            return;
        }
        setSaving(true);
        try {
            await NilaiTugasResponse.update(item.idNilai, { nilai: parsed });
            onSave(item.idNilai, parsed);
        } catch {
            Alert.alert('Error', 'Gagal menyimpan nilai.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <KeyboardAvoidingView
                style={styles.modalOverlay}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <View style={styles.modalBox}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>✏️ BERI NILAI</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Text style={styles.modalClose}>✕</Text>
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.modalSubtitle}>
                        {namaSiswa} — Tugas ke-{item?.tugasKe}
                    </Text>

                    <Text style={styles.fieldLabel}>NILAI (0 – 100) *</Text>
                    <TextInput
                        style={[styles.input, styles.inputLarge]}
                        value={nilai}
                        onChangeText={setNilai}
                        keyboardType="numeric"
                        placeholder="Contoh: 85"
                        placeholderTextColor="#aaa"
                        maxLength={3}
                    />

                    <View style={styles.modalActions}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                            <Text style={styles.cancelBtnText}>BATAL</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.primaryBtnSmall, { opacity: saving ? 0.5 : 1 }]}
                            onPress={handleSave}
                            disabled={saving}
                        >
                            <Text style={styles.primaryBtnSmallText}>
                                {saving ? 'MENYIMPAN...' : '💾 SIMPAN'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

// ─────────────────────────────────────────────
// VIEW GURU
// ─────────────────────────────────────────────
const ViewGuru = ({ idRombel, idMapel }) => {
    const [nilaiTugas, setNilaiTugas]   = useState([]);
    const [filter, setFilter]           = useState('semua');
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading]         = useState(true);
    const [refreshing, setRefreshing]   = useState(false);
    const [error, setError]             = useState(null);
    const [editItem, setEditItem]       = useState(null);

    const fetchData = useCallback(async (isRefresh = false) => {
        try {
            isRefresh ? setRefreshing(true) : setLoading(true);
            setError(null);
            let res;
            if (idRombel && idMapel)      res = await NilaiTugasResponse.getByRombelAndMapel(idRombel, idMapel);
            else if (idRombel)            res = await NilaiTugasResponse.getByRombel(idRombel);
            else                          res = await NilaiTugasResponse.getAll();

            let arr = [];
            if (Array.isArray(res))                 arr = res;
            else if (Array.isArray(res?.data))       arr = res.data;
            else if (Array.isArray(res?.data?.data)) arr = res.data.data;
            setNilaiTugas(arr);
        } catch {
            setError('Gagal memuat data nilai tugas.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [idRombel, idMapel]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const handleDelete = async (id) => {
        try {
            await NilaiTugasResponse.delete(id);
            setNilaiTugas((prev) => prev.filter((n) => n.idNilai !== id));
        } catch {
            Alert.alert('Error', 'Gagal menghapus data.');
        }
    };

    const handleSaveNilai = (id, nilaiBaru) => {
        setNilaiTugas((prev) => prev.map((n) => (n.idNilai === id ? { ...n, nilai: nilaiBaru } : n)));
        setEditItem(null);
    };

    const tuntasCount      = nilaiTugas.filter((n) => n.nilai !== null && n.nilai >= 70).length;
    const belumTuntasCount = nilaiTugas.filter((n) => n.nilai === null || n.nilai < 70).length;
    const rataRata = nilaiTugas.length > 0
        ? (nilaiTugas.reduce((s, n) => s + (n.nilai ?? 0), 0) / nilaiTugas.length).toFixed(1)
        : '-';

    const filtered = nilaiTugas.filter((n) => {
        const nama  = (n.siswa?.namaSiswa ?? n.namaSiswa ?? '').toLowerCase();
        const tugas = String(n.tugasKe ?? '');
        const matchSearch = searchQuery === '' || nama.includes(searchQuery.toLowerCase()) || tugas.includes(searchQuery);
        if (filter === 'tuntas')       return matchSearch && n.nilai !== null && n.nilai >= 70;
        if (filter === 'belum_tuntas') return matchSearch && (n.nilai === null || n.nilai < 70);
        return matchSearch;
    });

    const filterTabs = [
        { key: 'semua',        label: `Semua (${nilaiTugas.length})` },
        { key: 'tuntas',       label: `✅ Tuntas (${tuntasCount})` },
        { key: 'belum_tuntas', label: `❌ Belum (${belumTuntasCount})` },
    ];

    const renderHeader = () => (
        <View>
            {/* Statistik */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsScroll}>
                <View style={styles.statsRow}>
                    <StatCard icon="📋" value={nilaiTugas.length} label="Total"       color={T.tertiary}  />
                    <StatCard icon="✅" value={tuntasCount}        label="Tuntas"      color="#d4f5d4"     />
                    <StatCard icon="❌" value={belumTuntasCount}   label="Belum"       color="#ffd6d6"     />
                    <StatCard icon="📊" value={rataRata}           label="Rata-rata"   color={T.highlight} />
                </View>
            </ScrollView>

            {/* Search */}
            <View style={styles.searchBox}>
                <TextInput
                    style={styles.searchInput}
                    placeholder="🔍 Cari siswa / tugas ke-..."
                    placeholderTextColor="#aaa"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>

            {/* Filter tabs */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll}>
                <View style={styles.tabsRow}>
                    {filterTabs.map((tab) => (
                        <TouchableOpacity
                            key={tab.key}
                            style={[styles.filterTab, filter === tab.key && styles.filterTabActive]}
                            onPress={() => setFilter(tab.key)}
                        >
                            <Text style={[styles.filterTabText, filter === tab.key && styles.filterTabTextActive]}>
                                {tab.label.toUpperCase()}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>

            {error && (
                <View style={styles.errorBanner}>
                    <Text style={styles.errorText}>⚠️ {error}</Text>
                </View>
            )}

            <Text style={styles.sectionTitle}>📋 NILAI TUGAS SISWA</Text>
        </View>
    );

    if (loading) return (
        <View style={styles.loadingCenter}>
            <ActivityIndicator size="large" color={T.highlight} />
            <Text style={styles.loadingText}>Memuat data nilai tugas...</Text>
        </View>
    );

    return (
        <>
            <FlatList
                data={filtered}
                keyExtractor={(item) => String(item.idNilai)}
                renderItem={({ item }) => (
                    <NilaiTugasItemGuru
                        item={item}
                        onDelete={handleDelete}
                        onEditNilai={setEditItem}
                    />
                )}
                ListHeaderComponent={renderHeader}
                ListEmptyComponent={<EmptyState message="Tidak Ada Data Nilai Tugas" />}
                contentContainerStyle={styles.listPadding}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => fetchData(true)}
                        colors={[T.highlight]}
                    />
                }
            />

            <ModalEditNilai
                visible={!!editItem}
                item={editItem}
                onSave={handleSaveNilai}
                onClose={() => setEditItem(null)}
            />
        </>
    );
};

// ─────────────────────────────────────────────
// Form Input Tugas (Siswa)
// ─────────────────────────────────────────────
const FormInputTugas = ({ visible, idAnggota, idMapel, onClose, onSuccess }) => {
    const [tugasKe, setTugasKe]     = useState('');
    const [catatan, setCatatan]     = useState('');
    const [files, setFiles]         = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [progress, setProgress]   = useState({});
    const [successMsg, setSuccessMsg] = useState('');
    const [error, setError]         = useState('');

    const handlePickFile = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: '*/*',
                copyToCacheDirectory: true,
                multiple: true,
            });
            if (result.canceled) return;
            const picked = result.assets ?? [];
            setFiles((prev) => {
                const existingNames = new Set(prev.map((f) => f.name));
                const fresh = picked.filter((f) => !existingNames.has(f.name));
                return [...prev, ...fresh];
            });
        } catch (e) {
            Alert.alert('Error', 'Gagal memilih file.');
        }
    };

    const handleSubmit = async () => {
        if (!tugasKe) { Alert.alert('Validasi', 'Tugas ke- harus diisi.'); return; }
        setSubmitting(true);
        setError('');
        setSuccessMsg('');
        try {
            // 1. Create nilai_tugas
            const res = await NilaiTugasResponse.create({
                id_anggota:    idAnggota,
                id_mapel:      idMapel,
                tugas_ke:      parseInt(tugasKe, 10),
                catatan:       catatan || null,
                tanggal_input: TODAY,
            });

            const created = res?.data ?? res;
            const idNilai = created?.idNilai ?? created?.id_nilai;
            if (!idNilai) throw new Error('idNilai tidak ditemukan dari response server.');

            // 2. Upload file-file
            for (let i = 0; i < files.length; i++) {
                const f = files[i];
                await NilaiTugasResponse.uploadFile(idNilai, {
                    uri:      f.uri,
                    name:     f.name,
                    mimeType: f.mimeType ?? 'application/octet-stream',
                }, (pct) => setProgress((prev) => ({ ...prev, [i]: pct })));
            }

            setSuccessMsg(`✅ Tugas ke-${tugasKe} berhasil dikumpulkan${files.length > 0 ? ` + ${files.length} file` : ''}!`);
            setTugasKe('');
            setCatatan('');
            setFiles([]);
            setProgress({});
            if (onSuccess) onSuccess();
            setTimeout(() => { setSuccessMsg(''); onClose(); }, 1500);
        } catch (e) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Gagal mengumpulkan tugas.');
        } finally {
            setSubmitting(false);
        }
    };

    const totalProgress = files.length > 0
        ? Math.round(Object.values(progress).reduce((s, v) => s + v, 0) / files.length)
        : 0;

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <KeyboardAvoidingView
                style={styles.modalOverlay}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <View style={[styles.modalBox, { maxHeight: '95%' }]}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>📤 KUMPULKAN TUGAS</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Text style={styles.modalClose}>✕</Text>
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        {successMsg ? (
                            <View style={styles.successBanner}>
                                <Text style={styles.successText}>{successMsg}</Text>
                            </View>
                        ) : null}
                        {error ? (
                            <View style={styles.uploadError}>
                                <Text style={styles.uploadErrorText}>⚠️ {error}</Text>
                            </View>
                        ) : null}

                        {/* Tugas ke */}
                        <Text style={styles.fieldLabel}>TUGAS KE- *</Text>
                        <TextInput
                            style={styles.input}
                            value={tugasKe}
                            onChangeText={setTugasKe}
                            keyboardType="numeric"
                            placeholder="Contoh: 1, 2, 3"
                            placeholderTextColor="#aaa"
                            editable={!submitting}
                        />

                        {/* Catatan */}
                        <Text style={styles.fieldLabel}>CATATAN (OPSIONAL)</Text>
                        <TextInput
                            style={[styles.input, styles.inputMultiline]}
                            value={catatan}
                            onChangeText={setCatatan}
                            placeholder="Tulis catatan pengumpulan jika ada..."
                            placeholderTextColor="#aaa"
                            multiline
                            numberOfLines={3}
                            editable={!submitting}
                        />

                        {/* Upload File */}
                        <Text style={styles.fieldLabel}>📎 LAMPIRAN FILE (OPSIONAL)</Text>
                        <TouchableOpacity
                            style={[styles.uploadDropZone, { opacity: submitting ? 0.5 : 1 }]}
                            onPress={!submitting ? handlePickFile : undefined}
                        >
                            <Text style={{ fontSize: 24 }}>📁</Text>
                            <Text style={styles.uploadDropText}>KETUK UNTUK PILIH FILE</Text>
                            <Text style={styles.uploadDropSub}>Bisa pilih lebih dari satu file</Text>
                        </TouchableOpacity>

                        {/* Daftar file */}
                        {files.length > 0 && (
                            <View style={{ marginTop: 10 }}>
                                {files.map((f, i) => (
                                    <View key={i} style={styles.fileRow}>
                                        <Text style={styles.fileIcon}>{getFileIcon(f.mimeType)}</Text>
                                        <View style={styles.fileInfo}>
                                            <Text style={styles.fileName} numberOfLines={1}>{f.name}</Text>
                                            <Text style={styles.fileSize}>{formatBytes(f.size)}</Text>
                                            {submitting && progress[i] !== undefined && (
                                                <View style={[styles.progressTrack, { marginTop: 4 }]}>
                                                    <View style={[styles.progressFill, { width: `${progress[i]}%` }]} />
                                                </View>
                                            )}
                                        </View>
                                        {!submitting && (
                                            <TouchableOpacity
                                                style={styles.fileDeleteBtn}
                                                onPress={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                                            >
                                                <Text style={styles.fileDeleteBtnText}>✕</Text>
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                ))}
                            </View>
                        )}

                        {/* Progress total */}
                        {submitting && files.length > 0 && (
                            <View style={{ marginTop: 12 }}>
                                <Text style={styles.fieldLabel}>⏫ MENGUPLOAD FILE... {totalProgress}%</Text>
                                <View style={styles.progressTrack}>
                                    <View style={[styles.progressFill, { width: `${totalProgress}%` }]} />
                                </View>
                            </View>
                        )}

                        <TouchableOpacity
                            style={[styles.primaryBtn, { opacity: submitting ? 0.5 : 1, marginTop: 20 }]}
                            onPress={handleSubmit}
                            disabled={submitting}
                        >
                            <Text style={styles.primaryBtnText}>
                                {submitting
                                    ? (files.length > 0 ? `⏫ MENGUPLOAD... ${totalProgress}%` : 'MENGUMPULKAN...')
                                    : `📤 KUMPULKAN TUGAS${files.length > 0 ? ` + ${files.length} FILE` : ''}`
                                }
                            </Text>
                        </TouchableOpacity>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

// ─────────────────────────────────────────────
// VIEW SISWA
// ─────────────────────────────────────────────
const ViewSiswa = ({ idSiswa, idAnggota: idAnggotaProp }) => {
    const [semuaNilai, setSemuaNilai]       = useState([]);
    const [idAnggota, setIdAnggota]         = useState(idAnggotaProp ?? null);
    const [mapelList, setMapelList]         = useState([]);
    const [selectedMapel, setSelectedMapel] = useState(null);
    const [loading, setLoading]             = useState(true);
    const [refreshing, setRefreshing]       = useState(false);
    const [error, setError]                 = useState(null);
    const [expandedId, setExpandedId]       = useState(null);
    const [showFormTugas, setShowFormTugas] = useState(false);
    const [fileRefresh, setFileRefresh]     = useState({});

    const fetchData = useCallback(async (isRefresh = false) => {
        if (!idSiswa) return;
        try {
            isRefresh ? setRefreshing(true) : setLoading(true);
            setError(null);

            const mapelRes = await NilaiTugasResponse.getMapelBySiswa(idSiswa);
            const mapelArr = Array.isArray(mapelRes?.data) ? mapelRes.data
                : Array.isArray(mapelRes) ? mapelRes : [];
            setMapelList(mapelArr.map((m) => ({
                idMapel:   m.id_mapel   ?? m.idMapel,
                namaMapel: m.nama_mapel ?? m.namaMapel ?? `Mapel ${m.id_mapel}`,
            })));

            const nilaiRes = await NilaiTugasResponse.getBySiswa(idSiswa);
            const nilaiArr = Array.isArray(nilaiRes?.data) ? nilaiRes.data
                : Array.isArray(nilaiRes) ? nilaiRes : [];
            setSemuaNilai(nilaiArr);
        } catch {
            setError('Gagal memuat data. Silakan coba lagi.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [idSiswa]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const nilaiMapelIni = selectedMapel
        ? semuaNilai.filter((n) => (n.idMapel ?? n.id_mapel) === selectedMapel.idMapel)
        : [];

    const tuntasCount = nilaiMapelIni.filter((n) => n.nilai !== null && n.nilai >= 70).length;
    const rataRata = nilaiMapelIni.filter((n) => n.nilai !== null).length > 0
        ? (nilaiMapelIni.filter((n) => n.nilai !== null)
            .reduce((s, n) => s + n.nilai, 0) /
           nilaiMapelIni.filter((n) => n.nilai !== null).length).toFixed(1)
        : '-';

    const renderHeader = () => (
        <View>
            {/* Pilih Mapel */}
            <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>📚 PILIH MATA PELAJARAN</Text>
                {loading ? <LoadingSkeleton /> : error ? (
                    <View style={styles.errorBanner}>
                        <Text style={styles.errorText}>⚠️ {error}</Text>
                    </View>
                ) : mapelList.length === 0 ? (
                    <Text style={styles.noDataText}>Belum ada riwayat tugas di mapel manapun.</Text>
                ) : (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        <View style={styles.mapelRow}>
                            {mapelList.map((m) => (
                                <TouchableOpacity
                                    key={m.idMapel}
                                    style={[
                                        styles.mapelBtn,
                                        selectedMapel?.idMapel === m.idMapel && styles.mapelBtnActive,
                                    ]}
                                    onPress={() => { setSelectedMapel(m); setExpandedId(null); }}
                                >
                                    <Text style={[
                                        styles.mapelBtnText,
                                        selectedMapel?.idMapel === m.idMapel && styles.mapelBtnTextActive,
                                    ]}>
                                        {m.namaMapel.toUpperCase()}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </ScrollView>
                )}
            </View>

            {/* Kumpulkan tugas */}
            {idAnggota && selectedMapel ? (
                <TouchableOpacity
                    style={styles.addBtn}
                    onPress={() => setShowFormTugas(true)}
                >
                    <Text style={styles.addBtnText}>📤 KUMPULKAN TUGAS BARU</Text>
                </TouchableOpacity>
            ) : (
                <View style={styles.infoBanner}>
                    <Text style={styles.infoBannerText}>
                        {loading ? '⏳ Memuat data...' :
                         !idAnggota ? '⚠️ Data keanggotaan kelas tidak ditemukan. Hubungi admin.' :
                         '👆 Pilih mata pelajaran di atas untuk mengumpulkan tugas.'}
                    </Text>
                </View>
            )}

            {/* Statistik mapel */}
            {selectedMapel && !loading && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsScroll}>
                    <View style={styles.statsRow}>
                        <StatCard icon="📤" value={nilaiMapelIni.length}                                  label="Dikumpulkan"   color={T.tertiary}  />
                        <StatCard icon="✅" value={nilaiMapelIni.filter((n) => n.nilai !== null).length}  label="Sudah Dinilai" color="#d4f5d4"     />
                        <StatCard icon="🏆" value={tuntasCount}                                           label="Tuntas ≥70"    color={T.highlight} />
                        <StatCard icon="📊" value={rataRata}                                              label="Rata-rata"     color="#fff3cd"     />
                    </View>
                </ScrollView>
            )}

            {selectedMapel && (
                <Text style={styles.sectionTitle}>
                    📊 NILAI TUGAS — {selectedMapel.namaMapel.toUpperCase()}
                </Text>
            )}
        </View>
    );

    if (!idSiswa) return (
        <View style={styles.loadingCenter}>
            <Text style={{ color: T.secondary, fontWeight: 'bold' }}>
                ⚠️ Session tidak ditemukan. Silakan login ulang.
            </Text>
        </View>
    );

    const listData = selectedMapel ? nilaiMapelIni : [];

    return (
        <>
            <FlatList
                data={listData}
                keyExtractor={(item) => String(item.idNilai)}
                renderItem={({ item }) => {
                    const badge = getNilaiBadgeStyle(item.nilai);
                    const isExpanded = expandedId === item.idNilai;
                    return (
                        <View style={styles.card}>
                            <View style={styles.cardRow}>
                                {/* Badge nilai */}
                                <View style={[styles.nilaiBadge, { backgroundColor: badge.bg }]}>
                                    <Text style={[styles.nilaiText, { color: badge.color }]}>
                                        {item.nilai ?? '?'}
                                    </Text>
                                </View>

                                {/* Info */}
                                <View style={styles.cardInfo}>
                                    <Text style={styles.cardTugasKe}>
                                        TUGAS KE-{item.tugasKe ?? item.tugas_ke}
                                    </Text>
                                    <Text style={styles.cardMeta}>
                                        📅 {formatTanggal(item.tanggalInput ?? item.tanggal_input)}
                                    </Text>
                                    {item.catatan ? (
                                        <Text style={styles.catatanText}>💬 {item.catatan}</Text>
                                    ) : null}
                                </View>

                                {/* Status + toggle file */}
                                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                                    <View style={[styles.statusPill, {
                                        backgroundColor: item.nilai !== null ? badge.bg : '#f0f0f0',
                                    }]}>
                                        <Text style={[styles.statusPillText, {
                                            color: item.nilai !== null ? badge.color : T.paragraph,
                                        }]}>
                                            {item.nilai !== null
                                                ? (item.nilai >= 70 ? '✅ TUNTAS' : '❌ BELUM')
                                                : '⏳ MENUNGGU'}
                                        </Text>
                                    </View>
                                    <TouchableOpacity
                                        style={[styles.fileToggleBtn, isExpanded && styles.fileToggleBtnActive]}
                                        onPress={() => setExpandedId(isExpanded ? null : item.idNilai)}
                                    >
                                        <Text style={styles.fileToggleBtnText}>
                                            📎 {isExpanded ? '▲' : '▼'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {/* Panel File Siswa */}
                            {isExpanded && (
                                <View style={styles.filePanel}>
                                    <Text style={styles.filePanelTitle}>📎 FILE YANG SUDAH DIKUMPULKAN</Text>
                                    <FileTugasList
                                        idNilai={item.idNilai}
                                        canDelete={true}
                                        onRefreshTrigger={fileRefresh[item.idNilai] ?? 0}
                                        onFileDeleted={() =>
                                            setFileRefresh((prev) => ({ ...prev, [item.idNilai]: (prev[item.idNilai] ?? 0) + 1 }))
                                        }
                                    />
                                    <Text style={[styles.filePanelTitle, { marginTop: 14 }]}>⬆️ UPLOAD FILE TAMBAHAN</Text>
                                    <UploadFileTugas
                                        idNilai={item.idNilai}
                                        onUploaded={() => {
                                            setExpandedId(null);
                                            setTimeout(() => setExpandedId(item.idNilai), 100);
                                            setFileRefresh((prev) => ({ ...prev, [item.idNilai]: (prev[item.idNilai] ?? 0) + 1 }));
                                        }}
                                    />
                                </View>
                            )}
                        </View>
                    );
                }}
                ListHeaderComponent={renderHeader}
                ListEmptyComponent={
                    selectedMapel
                        ? <EmptyState message="Belum ada tugas dikumpulkan untuk mapel ini" />
                        : null
                }
                contentContainerStyle={styles.listPadding}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => fetchData(true)}
                        colors={[T.highlight]}
                    />
                }
            />

            {/* Modal form kumpulkan tugas */}
            <FormInputTugas
                visible={showFormTugas}
                idAnggota={idAnggota}
                idMapel={selectedMapel?.idMapel}
                onClose={() => setShowFormTugas(false)}
                onSuccess={() => fetchData(true)}
            />
        </>
    );
};

// ─────────────────────────────────────────────
// Halaman Utama
// ─────────────────────────────────────────────
const NilaiTugasFitur = ({ route }) => {
    const role      = route?.params?.role      ?? 'Guru';
    const idRombel  = route?.params?.idRombel  ?? null;
    const idMapel   = route?.params?.idMapel   ?? null;
    const idSiswa   = route?.params?.idSiswa   ?? null;
    const idAnggota = route?.params?.idAnggota ?? null;
    const isGuru    = role.toLowerCase() === 'guru';

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar barStyle="dark-content" backgroundColor={T.main} />

            {/* Header */}
            <View style={[styles.pageHeader, { backgroundColor: isGuru ? T.highlight : T.tertiary }]}>
                <Text style={styles.pageHeaderText}>
                    {isGuru ? '👩‍🏫 MODE GURU — KELOLA & BERI NILAI' : '👨‍🎓 MODE SISWA — KUMPULKAN & PANTAU NILAI'}
                </Text>
            </View>

            {isGuru
                ? <ViewGuru idRombel={idRombel} idMapel={idMapel} />
                : <ViewSiswa idSiswa={idSiswa} idAnggota={idAnggota} />
            }
        </SafeAreaView>
    );
};

export default NilaiTugasFitur;

// ─────────────────────────────────────────────
// Styles (HappyHues Neo-Brutalist)
// ─────────────────────────────────────────────
const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: T.main,
    },

    pageHeader: {
        padding: 12,
        borderBottomWidth: BORDER,
        borderColor: T.stroke,
    },
    pageHeaderText: {
        fontWeight: '900',
        fontSize: 11,
        color: T.stroke,
        letterSpacing: 1,
    },

    loadingCenter: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
        padding: 24,
    },
    loadingText: {
        fontWeight: 'bold',
        color: T.paragraph,
    },

    listPadding: {
        padding: 16,
        paddingBottom: 40,
    },

    // Stats
    statsScroll: { marginBottom: 12 },
    statsRow: {
        flexDirection: 'row',
        gap: 10,
        paddingVertical: 4,
    },
    statCard: {
        width: 82,
        padding: 10,
        alignItems: 'center',
        borderWidth: BORDER,
        borderColor: T.stroke,
        shadowColor: T.stroke,
        shadowOffset: { width: SHADOW, height: SHADOW },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 4,
    },
    statIcon:  { fontSize: 20, marginBottom: 4 },
    statValue: { fontWeight: '900', fontSize: 18, color: T.stroke },
    statLabel: { fontSize: 9, fontWeight: 'bold', color: T.paragraph, letterSpacing: 0.5, textAlign: 'center' },

    // Tombol tambah / submit
    addBtn: {
        backgroundColor: T.highlight,
        borderWidth: BORDER,
        borderColor: T.stroke,
        padding: 14,
        alignItems: 'center',
        marginBottom: 12,
        shadowColor: T.stroke,
        shadowOffset: { width: SHADOW, height: SHADOW },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 4,
    },
    addBtnText: {
        fontWeight: '900',
        fontSize: 13,
        color: T.stroke,
        letterSpacing: 1,
    },

    // Search
    searchBox: { marginBottom: 12 },
    searchInput: {
        borderWidth: BORDER,
        borderColor: T.stroke,
        padding: 12,
        fontWeight: 'bold',
        fontSize: 13,
        color: T.stroke,
        backgroundColor: T.main,
    },

    // Filter tabs
    tabsScroll: { marginBottom: 16 },
    tabsRow: { flexDirection: 'row', gap: 8 },
    filterTab: {
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderWidth: BORDER,
        borderColor: T.stroke,
        backgroundColor: T.main,
    },
    filterTabActive: {
        backgroundColor: T.highlight,
        shadowColor: T.stroke,
        shadowOffset: { width: 3, height: 3 },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 3,
        transform: [{ translateX: -2 }, { translateY: -2 }],
    },
    filterTabText: {
        fontWeight: 'bold',
        fontSize: 11,
        color: T.stroke,
        letterSpacing: 0.5,
    },
    filterTabTextActive: { fontWeight: '900' },

    // Section title & card
    sectionTitle: {
        fontWeight: '900',
        fontSize: 13,
        color: T.stroke,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 12,
    },
    sectionCard: {
        backgroundColor: T.main,
        borderWidth: BORDER,
        borderColor: T.stroke,
        padding: 16,
        marginBottom: 12,
        shadowColor: T.stroke,
        shadowOffset: { width: SHADOW, height: SHADOW },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 4,
    },

    // Main card
    card: {
        backgroundColor: T.main,
        borderWidth: BORDER,
        borderColor: T.stroke,
        marginBottom: 12,
        shadowColor: T.stroke,
        shadowOffset: { width: SHADOW, height: SHADOW },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 4,
    },
    cardRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        padding: 16,
    },
    cardInfo: { flex: 1, minWidth: 0 },
    cardHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 4,
        marginBottom: 4,
    },
    cardTugasKe: {
        fontWeight: '900',
        fontSize: 13,
        color: T.stroke,
        letterSpacing: 0.5,
    },
    cardDate: {
        fontSize: 11,
        color: T.paragraph,
        fontWeight: 'bold',
    },
    cardName: {
        fontWeight: '900',
        fontSize: 14,
        color: T.stroke,
        letterSpacing: 0.5,
        flex: 1,
    },
    cardMeta: {
        fontSize: 12,
        color: T.paragraph,
        marginTop: 2,
    },
    catatanText: {
        fontSize: 11,
        color: T.paragraph,
        fontStyle: 'italic',
        marginTop: 4,
    },

    // Nilai badge
    nilaiBadge: {
        width: 60,
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: BORDER,
        borderColor: T.stroke,
        shadowColor: T.stroke,
        shadowOffset: { width: 3, height: 3 },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 3,
        flexShrink: 0,
    },
    nilaiText: {
        fontWeight: '900',
        fontSize: 18,
    },

    // Card actions (guru)
    cardActions: {
        flexDirection: 'row',
        borderTopWidth: 2,
        borderColor: T.stroke,
    },
    editBtn: {
        flex: 1,
        padding: 10,
        alignItems: 'center',
        backgroundColor: T.highlight,
        borderRightWidth: 1,
        borderColor: T.stroke,
    },
    editBtnText: {
        fontWeight: '900',
        fontSize: 12,
        color: T.stroke,
        letterSpacing: 0.5,
    },
    deleteBtn: {
        flex: 1,
        padding: 10,
        alignItems: 'center',
        backgroundColor: '#ffd6d6',
    },
    deleteBtnText: {
        fontWeight: '900',
        fontSize: 12,
        color: '#8b0000',
        letterSpacing: 0.5,
    },

    // File toggle button
    fileToggleBtn: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderWidth: 2,
        borderColor: T.stroke,
        backgroundColor: T.tertiary,
    },
    fileToggleBtnActive: {
        backgroundColor: T.highlight,
    },
    fileToggleBtnText: {
        fontWeight: '900',
        fontSize: 10,
        color: T.stroke,
        letterSpacing: 0.5,
    },
    noFileText: {
        fontSize: 11,
        color: T.paragraph,
        marginTop: 6,
    },

    // File panel (expand)
    filePanel: {
        padding: 16,
        borderTopWidth: 2,
        borderColor: T.stroke,
        borderStyle: 'dashed',
        backgroundColor: '#fafafa',
    },
    filePanelGuru: {
        padding: 16,
        borderTopWidth: 2,
        borderColor: T.stroke,
        borderStyle: 'dashed',
        backgroundColor: '#fafafa',
    },
    filePanelTitle: {
        fontWeight: '900',
        fontSize: 11,
        color: T.stroke,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 8,
    },

    // File rows
    fileRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: 10,
        marginBottom: 6,
        backgroundColor: '#f9f9f9',
        borderWidth: 2,
        borderColor: T.stroke,
    },
    fileIcon: { fontSize: 18 },
    fileInfo: { flex: 1, minWidth: 0 },
    fileName: {
        fontWeight: 'bold',
        fontSize: 12,
        color: T.stroke,
    },
    fileSize: {
        fontSize: 11,
        color: T.paragraph,
        marginTop: 2,
    },
    fileViewBtn: {
        padding: 6,
        backgroundColor: T.tertiary,
        borderWidth: 2,
        borderColor: T.stroke,
    },
    fileViewBtnText: { fontSize: 14 },
    fileDeleteBtn: {
        padding: 6,
        backgroundColor: '#ffd6d6',
        borderWidth: 2,
        borderColor: T.stroke,
    },
    fileDeleteBtnText: {
        fontSize: 14,
        color: '#8b0000',
    },
    fileLoadingText: {
        fontSize: 12,
        color: T.paragraph,
        fontWeight: 'bold',
    },
    fileEmptyText: {
        fontSize: 12,
        color: T.paragraph,
    },

    // Upload
    uploadContainer: { marginTop: 4 },
    uploadDropZone: {
        padding: 20,
        borderWidth: 3,
        borderColor: T.stroke,
        borderStyle: 'dashed',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#fafafa',
    },
    uploadDropText: {
        fontWeight: '900',
        fontSize: 12,
        color: T.stroke,
        letterSpacing: 0.5,
    },
    uploadDropSub: {
        fontSize: 11,
        color: T.paragraph,
    },
    uploadError: {
        padding: 10,
        backgroundColor: '#fff0f0',
        borderWidth: 2,
        borderColor: '#8b0000',
        marginBottom: 8,
    },
    uploadErrorText: {
        fontWeight: 'bold',
        color: '#8b0000',
        fontSize: 12,
    },

    // Progress bar
    progressTrack: {
        height: 8,
        backgroundColor: '#e0e0e0',
        borderWidth: 2,
        borderColor: T.stroke,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: T.highlight,
    },

    // Mapel (siswa)
    mapelRow: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
    mapelBtn: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderWidth: BORDER,
        borderColor: T.stroke,
        backgroundColor: T.main,
    },
    mapelBtnActive: {
        backgroundColor: T.highlight,
        shadowColor: T.stroke,
        shadowOffset: { width: 3, height: 3 },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 3,
        transform: [{ translateX: -2 }, { translateY: -2 }],
    },
    mapelBtnText: {
        fontWeight: 'bold',
        fontSize: 12,
        color: T.stroke,
        letterSpacing: 0.5,
    },
    mapelBtnTextActive: { fontWeight: '900' },

    // Status pill
    statusPill: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderWidth: 2,
        borderColor: T.stroke,
    },
    statusPillText: {
        fontSize: 9,
        fontWeight: '900',
        letterSpacing: 0.5,
    },

    // Info / warning banners
    infoBanner: {
        padding: 14,
        backgroundColor: '#fff3cd',
        borderWidth: BORDER,
        borderColor: T.stroke,
        marginBottom: 12,
    },
    infoBannerText: {
        fontWeight: 'bold',
        fontSize: 13,
        color: T.stroke,
    },
    errorBanner: {
        padding: 14,
        backgroundColor: '#fff0f0',
        borderWidth: 2,
        borderColor: '#8b0000',
        marginBottom: 12,
    },
    errorText: {
        fontWeight: 'bold',
        color: '#8b0000',
        fontSize: 13,
    },
    noDataText: {
        color: T.paragraph,
        fontWeight: 'bold',
        fontSize: 13,
    },

    // Skeleton
    skeletonCard: {
        height: 90,
        marginBottom: 12,
        backgroundColor: '#f0f0f0',
        borderWidth: BORDER,
        borderColor: T.stroke,
    },

    // Empty
    emptyContainer: { alignItems: 'center', paddingVertical: 60 },
    emptyIcon: { fontSize: 64, marginBottom: 16 },
    emptyText: {
        fontWeight: 'bold',
        fontSize: 15,
        color: T.paragraph,
        letterSpacing: 1,
        textAlign: 'center',
    },

    // Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalBox: {
        backgroundColor: T.main,
        borderTopWidth: BORDER,
        borderLeftWidth: BORDER,
        borderRightWidth: BORDER,
        borderColor: T.stroke,
        padding: 20,
        maxHeight: '90%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        paddingBottom: 12,
        borderBottomWidth: 2,
        borderColor: T.stroke,
    },
    modalTitle: {
        fontWeight: '900',
        fontSize: 15,
        color: T.stroke,
        letterSpacing: 1,
    },
    modalClose: {
        fontSize: 20,
        fontWeight: 'bold',
        color: T.stroke,
        padding: 4,
    },
    modalSubtitle: {
        fontWeight: 'bold',
        fontSize: 13,
        color: T.paragraph,
        marginBottom: 12,
    },
    modalActions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 20,
    },
    cancelBtn: {
        flex: 1,
        borderWidth: BORDER,
        borderColor: T.stroke,
        padding: 12,
        alignItems: 'center',
        backgroundColor: T.main,
    },
    cancelBtnText: {
        fontWeight: '900',
        fontSize: 13,
        color: T.stroke,
        letterSpacing: 0.5,
    },
    primaryBtnSmall: {
        flex: 1,
        backgroundColor: T.highlight,
        borderWidth: BORDER,
        borderColor: T.stroke,
        padding: 12,
        alignItems: 'center',
        shadowColor: T.stroke,
        shadowOffset: { width: 3, height: 3 },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 3,
    },
    primaryBtnSmallText: {
        fontWeight: '900',
        fontSize: 13,
        color: T.stroke,
        letterSpacing: 0.5,
    },

    // Form
    fieldLabel: {
        fontWeight: '900',
        fontSize: 11,
        color: T.stroke,
        letterSpacing: 0.5,
        marginBottom: 6,
        marginTop: 12,
    },
    input: {
        borderWidth: BORDER,
        borderColor: T.stroke,
        padding: 12,
        fontWeight: 'bold',
        fontSize: 14,
        color: T.stroke,
        backgroundColor: T.main,
    },
    inputLarge: {
        fontSize: 22,
        textAlign: 'center',
        fontWeight: '900',
    },
    inputMultiline: {
        height: 80,
        textAlignVertical: 'top',
    },

    primaryBtn: {
        backgroundColor: T.highlight,
        borderWidth: BORDER,
        borderColor: T.stroke,
        padding: 14,
        alignItems: 'center',
        shadowColor: T.stroke,
        shadowOffset: { width: SHADOW, height: SHADOW },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 4,
    },
    primaryBtnText: {
        fontWeight: '900',
        fontSize: 13,
        color: T.stroke,
        letterSpacing: 1,
    },

    successBanner: {
        padding: 12,
        backgroundColor: '#d4f5d4',
        borderWidth: 2,
        borderColor: '#1a6b1a',
        marginBottom: 12,
    },
    successText: {
        fontWeight: 'bold',
        color: '#1a6b1a',
        fontSize: 13,
    },
});