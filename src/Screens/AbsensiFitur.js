// src/Screens/AbsensiFitur.js
import React, { useEffect, useState, useCallback } from 'react';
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
} from 'react-native';
import { AbsensiResponse, normalizeAbsensiItem } from '../API/MuadzResponse/AbsensiResponse';

// ─────────────────────────────────────────────
// HappyHues Token (sesuai web)
// ─────────────────────────────────────────────
const T = {
    main:      '#fffffe',
    highlight: '#ff8906',
    secondary: '#f25f4c',
    tertiary:  '#e8d5b7',
    stroke:    '#0f0e17',
    paragraph: '#2a2a2a',
    button:    '#ff8906',
    buttonText:'#fffffe',
};

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
const formatTanggal = (isoString) => {
    if (!isoString) return '-';
    return new Date(isoString).toLocaleString('id-ID', {
        day: 'numeric', month: 'long', year: 'numeric',
    });
};

const getStatusStyle = (status) => {
    const s = (status ?? '').trim().toUpperCase();
    if (s === 'H' || s === 'HADIR') return { bg: '#d4f5d4', color: '#1a6b1a', icon: '✅', label: 'Hadir' };
    if (s === 'I' || s === 'IZIN')  return { bg: '#fff3cd', color: '#856404', icon: '📝', label: 'Izin'  };
    if (s === 'S' || s === 'SAKIT') return { bg: '#dce8ff', color: '#1a3a8b', icon: '🤒', label: 'Sakit' };
    if (s === 'A' || s === 'ALPHA' || s === 'ALPA') return { bg: '#ffd6d6', color: '#8b0000', icon: '❌', label: 'Alpha' };
    return { bg: '#f0f0f0', color: T.stroke, icon: '❓', label: status ?? '-' };
};

const normalizeStatusLabel = (status) => getStatusStyle(status).label.toLowerCase();

const STATUS_OPTIONS = ['Hadir', 'Izin', 'Sakit', 'Alpha'];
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
        <Text style={styles.emptyIcon}>📅</Text>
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
// Komponen: Baris Absensi (Guru)
// ─────────────────────────────────────────────
const AbsensiItemGuru = ({ item, onDelete }) => {
    const st = getStatusStyle(item.statusKehadiran);
    return (
        <View style={styles.card}>
            <View style={styles.cardRow}>
                {/* Badge status */}
                <View style={[styles.statusBadgeLarge, { backgroundColor: st.bg, borderColor: T.stroke }]}>
                    <Text style={styles.statusBadgeIcon}>{st.icon}</Text>
                    <Text style={[styles.statusBadgeLabel, { color: st.color }]}>
                        {st.label.toUpperCase()}
                    </Text>
                </View>

                {/* Info */}
                <View style={styles.cardInfo}>
                    <View style={styles.cardHeaderRow}>
                        <Text style={styles.cardName} numberOfLines={1}>{item.namaSiswa}</Text>
                        <Text style={styles.cardDate}>📅 {formatTanggal(item.tanggalPenilaian)}</Text>
                    </View>
                    <Text style={styles.cardMeta}>🪪 NIS: {item.nisSiswa}</Text>
                    <Text style={styles.cardMeta}>📖 Pertemuan ke-{item.tugasKe ?? '-'}</Text>
                </View>
            </View>

            {/* Hapus */}
            <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() =>
                    Alert.alert('Hapus Presensi', 'Yakin ingin menghapus data ini?', [
                        { text: 'Batal', style: 'cancel' },
                        { text: 'Hapus', style: 'destructive', onPress: () => onDelete(item.idPresensi) },
                    ])
                }
            >
                <Text style={styles.deleteBtnText}>🗑️ HAPUS</Text>
            </TouchableOpacity>
        </View>
    );
};

// ─────────────────────────────────────────────
// Form Input Presensi (Guru) — Modal
// ─────────────────────────────────────────────
const FormInputPresensi = ({ visible, onClose, onSuccess }) => {
    const [idAnggota, setIdAnggota]         = useState('');
    const [tugasKe, setTugasKe]             = useState('');
    const [statusKehadiran, setStatus]      = useState('Hadir');
    const [tanggal, setTanggal]             = useState(TODAY);
    const [submitting, setSubmitting]       = useState(false);
    const [successMsg, setSuccessMsg]       = useState('');

    const handleSubmit = async () => {
        if (!idAnggota || !tugasKe) {
            Alert.alert('Validasi', 'ID Anggota dan Pertemuan ke- harus diisi.');
            return;
        }
        setSubmitting(true);
        setSuccessMsg('');
        try {
            await AbsensiResponse.create({
                id_anggota:        parseInt(idAnggota, 10),
                tugas_ke:          parseInt(tugasKe, 10),
                status_kehadiran:  statusKehadiran,
                tanggal_penilaian: tanggal,
            });
            setSuccessMsg(`✅ Presensi berhasil — ${statusKehadiran}`);
            setIdAnggota('');
            setTugasKe('');
            setStatus('Hadir');
            setTanggal(TODAY);
            if (onSuccess) onSuccess();
            setTimeout(() => { setSuccessMsg(''); onClose(); }, 1200);
        } catch (err) {
            Alert.alert('Gagal', err?.response?.data?.message ?? err?.message ?? 'Terjadi kesalahan.');
        } finally {
            setSubmitting(false);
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
                        <Text style={styles.modalTitle}>📝 INPUT PRESENSI</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Text style={styles.modalClose}>✕</Text>
                        </TouchableOpacity>
                    </View>

                    {successMsg ? (
                        <View style={styles.successBanner}>
                            <Text style={styles.successText}>{successMsg}</Text>
                        </View>
                    ) : null}

                    <ScrollView showsVerticalScrollIndicator={false}>
                        {/* ID Anggota */}
                        <Text style={styles.fieldLabel}>ID ANGGOTA *</Text>
                        <TextInput
                            style={styles.input}
                            value={idAnggota}
                            onChangeText={setIdAnggota}
                            keyboardType="numeric"
                            placeholder="ID siswa dalam kelas"
                            placeholderTextColor="#aaa"
                        />

                        {/* Pertemuan ke- */}
                        <Text style={styles.fieldLabel}>PERTEMUAN KE- *</Text>
                        <TextInput
                            style={styles.input}
                            value={tugasKe}
                            onChangeText={setTugasKe}
                            keyboardType="numeric"
                            placeholder="1, 2, 3..."
                            placeholderTextColor="#aaa"
                        />

                        {/* Status */}
                        <Text style={styles.fieldLabel}>STATUS KEHADIRAN *</Text>
                        <View style={styles.statusGrid}>
                            {STATUS_OPTIONS.map((s) => {
                                const st = getStatusStyle(s);
                                const selected = statusKehadiran === s;
                                return (
                                    <TouchableOpacity
                                        key={s}
                                        style={[
                                            styles.statusOption,
                                            {
                                                backgroundColor: selected ? st.bg : T.main,
                                                borderColor: T.stroke,
                                                shadowColor: selected ? T.stroke : 'transparent',
                                            },
                                        ]}
                                        onPress={() => setStatus(s)}
                                    >
                                        <Text style={styles.statusOptionIcon}>{st.icon}</Text>
                                        <Text style={[styles.statusOptionText, { color: selected ? st.color : T.stroke }]}>
                                            {s.toUpperCase()}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        {/* Tanggal */}
                        <Text style={styles.fieldLabel}>TANGGAL</Text>
                        <TextInput
                            style={styles.input}
                            value={tanggal}
                            onChangeText={setTanggal}
                            placeholder="YYYY-MM-DD"
                            placeholderTextColor="#aaa"
                        />

                        <TouchableOpacity
                            style={[styles.primaryBtn, { opacity: submitting ? 0.5 : 1 }]}
                            onPress={handleSubmit}
                            disabled={submitting}
                        >
                            <Text style={styles.primaryBtnText}>
                                {submitting ? 'MENYIMPAN...' : '💾 SIMPAN PRESENSI'}
                            </Text>
                        </TouchableOpacity>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

// ─────────────────────────────────────────────
// VIEW GURU
// ─────────────────────────────────────────────
const ViewGuru = ({ idRombel }) => {
    const [absensi, setAbsensi]         = useState([]);
    const [filter, setFilter]           = useState('semua');
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading]         = useState(true);
    const [refreshing, setRefreshing]   = useState(false);
    const [error, setError]             = useState(null);
    const [showForm, setShowForm]       = useState(false);

    const fetchData = useCallback(async (isRefresh = false) => {
        try {
            isRefresh ? setRefreshing(true) : setLoading(true);
            setError(null);
            const res = idRombel
                ? await AbsensiResponse.getByRombel(idRombel)
                : await AbsensiResponse.getAll();
            const raw = Array.isArray(res) ? res : (res?.data ?? []);
            setAbsensi(raw.map(normalizeAbsensiItem));
        } catch {
            setError('Gagal memuat data presensi.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [idRombel]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const handleDelete = async (id) => {
        try {
            await AbsensiResponse.delete(id);
            setAbsensi((prev) => prev.filter((n) => n.idPresensi !== id));
        } catch {
            Alert.alert('Error', 'Gagal menghapus data presensi.');
        }
    };

    const countByStatus = (label) =>
        absensi.filter((n) => normalizeStatusLabel(n.statusKehadiran) === label).length;

    const filtered = absensi.filter((n) => {
        const nama  = (n.namaSiswa || '').toLowerCase();
        const nis   = String(n.nisSiswa || '').toLowerCase();
        const query = searchQuery.toLowerCase().trim();
        const matchSearch = query === '' || nama.includes(query) || nis.includes(query);
        if (!matchSearch) return false;
        if (filter === 'semua') return true;
        return normalizeStatusLabel(n.statusKehadiran) === filter;
    });

    const filterTabs = [
        { key: 'semua', label: `Semua (${absensi.length})` },
        { key: 'hadir', label: `✅ Hadir (${countByStatus('hadir')})` },
        { key: 'izin',  label: `📝 Izin (${countByStatus('izin')})` },
        { key: 'sakit', label: `🤒 Sakit (${countByStatus('sakit')})` },
        { key: 'alpha', label: `❌ Alpha (${countByStatus('alpha')})` },
    ];

    const renderHeader = () => (
        <View>
            {/* Statistik */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsScroll}>
                <View style={styles.statsRow}>
                    <StatCard icon="📅" value={absensi.length}         label="Total"  color={T.tertiary}  />
                    <StatCard icon="✅" value={countByStatus('hadir')}  label="Hadir"  color="#d4f5d4"     />
                    <StatCard icon="📝" value={countByStatus('izin')}   label="Izin"   color="#fff3cd"     />
                    <StatCard icon="🤒" value={countByStatus('sakit')}  label="Sakit"  color="#dce8ff"     />
                    <StatCard icon="❌" value={countByStatus('alpha')}  label="Alpha"  color="#ffd6d6"     />
                </View>
            </ScrollView>

            {/* Tombol tambah */}
            <TouchableOpacity style={styles.addBtn} onPress={() => setShowForm(true)}>
                <Text style={styles.addBtnText}>+ TAMBAH PRESENSI</Text>
            </TouchableOpacity>

            {/* Search */}
            <View style={styles.searchBox}>
                <TextInput
                    style={styles.searchInput}
                    placeholder="🔍 Cari nama / NIS..."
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

            <Text style={styles.sectionTitle}>📅 DATA PRESENSI SISWA</Text>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.loadingCenter}>
                <ActivityIndicator size="large" color={T.highlight} />
                <Text style={styles.loadingText}>Memuat data presensi...</Text>
            </View>
        );
    }

    return (
        <>
            <FlatList
                data={filtered}
                keyExtractor={(item) => String(item.idPresensi)}
                renderItem={({ item }) => (
                    <AbsensiItemGuru item={item} onDelete={handleDelete} />
                )}
                ListHeaderComponent={renderHeader}
                ListEmptyComponent={<EmptyState message="Tidak Ada Data Absensi" />}
                contentContainerStyle={styles.listPadding}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => fetchData(true)}
                        colors={[T.highlight]}
                    />
                }
            />

            <FormInputPresensi
                visible={showForm}
                onClose={() => setShowForm(false)}
                onSuccess={() => fetchData(true)}
            />
        </>
    );
};

// ─────────────────────────────────────────────
// VIEW SISWA
// ─────────────────────────────────────────────
const ViewSiswa = ({ idAnggota }) => {
    const [absensi, setAbsensi] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState(null);

    const fetchData = useCallback(async (isRefresh = false) => {
        try {
            isRefresh ? setRefreshing(true) : setLoading(true);
            setError(null);
            const res  = await AbsensiResponse.getAll();
            const raw  = Array.isArray(res) ? res : (res?.data ?? []);
            const norm = raw.map(normalizeAbsensiItem);
            setAbsensi(idAnggota ? norm.filter((n) => n.idAnggota === idAnggota) : norm);
        } catch {
            setError('Gagal memuat data absensi.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [idAnggota]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const countStatus  = (label) => absensi.filter((n) => normalizeStatusLabel(n.statusKehadiran) === label).length;
    const hadirCount   = countStatus('hadir');
    const persen       = absensi.length > 0 ? ((hadirCount / absensi.length) * 100).toFixed(0) : 0;
    const persenNum    = Number(persen);

    const renderHeader = () => (
        <View>
            {/* Rekap Statistik */}
            <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>📊 REKAP KEHADIRAN SAYA</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.statsRow}>
                        <StatCard icon="📅" value={absensi.length}      label="Total"     color={T.tertiary}  />
                        <StatCard icon="✅" value={hadirCount}           label="Hadir"     color="#d4f5d4"     />
                        <StatCard icon="📝" value={countStatus('izin')}  label="Izin"      color="#fff3cd"     />
                        <StatCard icon="🤒" value={countStatus('sakit')} label="Sakit"     color="#dce8ff"     />
                        <StatCard icon="❌" value={countStatus('alpha')} label="Alpha"     color="#ffd6d6"     />
                        <StatCard icon="📈" value={`${persen}%`}         label="% Hadir"   color={T.highlight} />
                    </View>
                </ScrollView>

                {/* Progress bar */}
                <View style={styles.progressContainer}>
                    <View style={styles.progressLabelRow}>
                        <Text style={styles.progressLabel}>PERSENTASE KEHADIRAN</Text>
                        <Text style={[styles.progressValue, { color: persenNum >= 75 ? '#1a6b1a' : '#8b0000' }]}>
                            {persen}%
                        </Text>
                    </View>
                    <View style={styles.progressTrack}>
                        <View style={[styles.progressFill, {
                            width: `${persen}%`,
                            backgroundColor: persenNum >= 75 ? '#1a6b1a' : '#8b0000',
                        }]} />
                    </View>
                    {persenNum < 75 && absensi.length > 0 && (
                        <Text style={styles.progressWarning}>
                            ⚠️ Kehadiranmu di bawah 75%. Perlu perhatian!
                        </Text>
                    )}
                </View>
            </View>

            {error && (
                <View style={styles.errorBanner}>
                    <Text style={styles.errorText}>⚠️ {error}</Text>
                </View>
            )}

            <Text style={styles.sectionTitle}>🗓️ RIWAYAT KEHADIRAN</Text>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.loadingCenter}>
                <ActivityIndicator size="large" color={T.highlight} />
                <Text style={styles.loadingText}>Memuat riwayat kehadiran...</Text>
            </View>
        );
    }

    return (
        <FlatList
            data={absensi}
            keyExtractor={(item) => String(item.idPresensi)}
            renderItem={({ item }) => {
                const st = getStatusStyle(item.statusKehadiran);
                return (
                    <View style={styles.card}>
                        <View style={styles.cardRow}>
                            <View style={[styles.statusBadgeSmall, { backgroundColor: st.bg, borderColor: T.stroke }]}>
                                <Text style={styles.statusBadgeIconSmall}>{st.icon}</Text>
                            </View>
                            <View style={styles.cardInfo}>
                                <Text style={styles.cardName}>Pertemuan ke-{item.tugasKe}</Text>
                                <Text style={styles.cardMeta}>📅 {formatTanggal(item.tanggalPenilaian)}</Text>
                            </View>
                            <View style={[styles.statusPill, { backgroundColor: st.bg, borderColor: T.stroke }]}>
                                <Text style={[styles.statusPillText, { color: st.color }]}>
                                    {st.label.toUpperCase()}
                                </Text>
                            </View>
                        </View>
                    </View>
                );
            }}
            ListHeaderComponent={renderHeader}
            ListEmptyComponent={<EmptyState message="Belum Ada Catatan Kehadiran" />}
            contentContainerStyle={styles.listPadding}
            refreshControl={
                <RefreshControl
                    refreshing={refreshing}
                    onRefresh={() => fetchData(true)}
                    colors={[T.highlight]}
                />
            }
        />
    );
};

// ─────────────────────────────────────────────
// Halaman Utama
// ─────────────────────────────────────────────
const AbsensiFitur = ({ route }) => {
    const role      = route?.params?.role      ?? 'Guru';
    const idAnggota = route?.params?.idAnggota ?? null;
    const idRombel  = route?.params?.idRombel  ?? null;
    const isGuru    = role.toLowerCase() === 'guru';

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar barStyle="dark-content" backgroundColor={T.main} />

            {/* Header */}
            <View style={[styles.pageHeader, { backgroundColor: isGuru ? T.highlight : T.tertiary }]}>
                <Text style={styles.pageHeaderText}>
                    {isGuru ? '👩‍🏫 MODE GURU — INPUT & KELOLA PRESENSI' : '👨‍🎓 MODE SISWA — PANTAU KEHADIRAN'}
                </Text>
            </View>

            {isGuru
                ? <ViewGuru idRombel={idRombel} />
                : <ViewSiswa idAnggota={idAnggota} />
            }
        </SafeAreaView>
    );
};

export default AbsensiFitur;

// ─────────────────────────────────────────────
// Styles (HappyHues Neo-Brutalist)
// ─────────────────────────────────────────────
const BORDER = 3;
const SHADOW = 4;

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: T.main,
    },

    // Header
    pageHeader: {
        padding: 12,
        borderBottomWidth: BORDER,
        borderColor: T.stroke,
    },
    pageHeaderText: {
        fontWeight: '900',
        fontSize: 12,
        color: T.stroke,
        letterSpacing: 1,
    },

    loadingCenter: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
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
        width: 80,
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
    statLabel: { fontSize: 9, fontWeight: 'bold', color: T.paragraph, letterSpacing: 0.5 },

    // Add button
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
    searchBox: {
        marginBottom: 12,
    },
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
    filterTabTextActive: {
        fontWeight: '900',
    },

    // Section title
    sectionTitle: {
        fontWeight: '900',
        fontSize: 14,
        color: T.stroke,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 12,
    },

    // Cards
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
        alignItems: 'flex-start',
        flexWrap: 'wrap',
        gap: 4,
        marginBottom: 4,
    },
    cardName: {
        fontWeight: '900',
        fontSize: 14,
        color: T.stroke,
        textTransform: 'uppercase',
        flex: 1,
    },
    cardDate: {
        fontSize: 11,
        color: T.paragraph,
        fontWeight: 'bold',
    },
    cardMeta: {
        fontSize: 12,
        color: T.paragraph,
        marginTop: 2,
    },

    // Status badge large (guru view)
    statusBadgeLarge: {
        width: 64,
        height: 64,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: BORDER,
        flexShrink: 0,
        shadowColor: T.stroke,
        shadowOffset: { width: 3, height: 3 },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 3,
    },
    statusBadgeIcon: { fontSize: 22 },
    statusBadgeLabel: { fontSize: 8, fontWeight: '900', letterSpacing: 0.5, marginTop: 2 },

    // Status badge small (siswa view)
    statusBadgeSmall: {
        width: 48,
        height: 48,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        flexShrink: 0,
    },
    statusBadgeIconSmall: { fontSize: 20 },

    // Status pill
    statusPill: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
        flexShrink: 0,
    },
    statusPillText: {
        fontSize: 9,
        fontWeight: '900',
        letterSpacing: 0.5,
    },

    // Delete button
    deleteBtn: {
        borderTopWidth: 2,
        borderColor: T.stroke,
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
        fontSize: 16,
        color: T.paragraph,
        letterSpacing: 1,
        textAlign: 'center',
    },

    // Error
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

    // Section card (siswa)
    sectionCard: {
        backgroundColor: T.main,
        borderWidth: BORDER,
        borderColor: T.stroke,
        padding: 16,
        marginBottom: 16,
        shadowColor: T.stroke,
        shadowOffset: { width: SHADOW, height: SHADOW },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 4,
    },

    // Progress bar
    progressContainer: { marginTop: 16 },
    progressLabelRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    progressLabel: {
        fontWeight: 'bold',
        fontSize: 11,
        color: T.paragraph,
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    progressValue: {
        fontWeight: '900',
        fontSize: 14,
    },
    progressTrack: {
        height: 16,
        backgroundColor: '#f0f0f0',
        borderWidth: 2,
        borderColor: T.stroke,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
    },
    progressWarning: {
        marginTop: 6,
        fontSize: 12,
        color: '#8b0000',
        fontWeight: 'bold',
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
        marginBottom: 16,
        paddingBottom: 12,
        borderBottomWidth: 2,
        borderColor: T.stroke,
    },
    modalTitle: {
        fontWeight: '900',
        fontSize: 16,
        color: T.stroke,
        letterSpacing: 1,
    },
    modalClose: {
        fontSize: 20,
        fontWeight: 'bold',
        color: T.stroke,
        padding: 4,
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
        marginBottom: 4,
    },
    statusGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 4,
    },
    statusOption: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderWidth: 2,
        borderRadius: 0,
        shadowOffset: { width: 3, height: 3 },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 3,
    },
    statusOptionIcon: { fontSize: 16 },
    statusOptionText: { fontWeight: '900', fontSize: 12, letterSpacing: 0.5 },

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

    primaryBtn: {
        backgroundColor: T.highlight,
        borderWidth: BORDER,
        borderColor: T.stroke,
        padding: 14,
        alignItems: 'center',
        marginTop: 20,
        shadowColor: T.stroke,
        shadowOffset: { width: SHADOW, height: SHADOW },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 4,
    },
    primaryBtnText: {
        fontWeight: '900',
        fontSize: 14,
        color: T.stroke,
        letterSpacing: 1,
    },
});