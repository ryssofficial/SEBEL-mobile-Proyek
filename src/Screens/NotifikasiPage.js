// src/Screens/NotifikasiPage.js
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    FlatList, 
    TouchableOpacity, 
    Alert, 
    ActivityIndicator,
    SafeAreaView
} from 'react-native';
import { HappyHuesTheme } from '../Constants/Theme';
import { BrutalistButton } from '../Components/Brutalist';
import { NotifikasiResponse } from '../API/ArisFitur/NotifikasiResponse';

// --- DATA DUMMY ---
const dummyData = [
    {
        idNotif: "d1",
        judul: "Pengumuman Sekolah",
        pesan: "Besok seluruh siswa diwajibkan memakai seragam pramuka lengkap.",
        tanggalNotif: new Date().toISOString(),
        isRead: false,
        isDeleted: false,
        deletedAt: null
    },
    {
        idNotif: "d2",
        judul: "Tugas Baru Menanti!",
        pesan: "Guru Matematika telah menambahkan tugas baru di dashboard Anda.",
        tanggalNotif: new Date(Date.now() - 86400000).toISOString(), // 1 hari yang lalu
        isRead: true,
        isDeleted: false,
        deletedAt: null
    },
    {
        idNotif: "d3",
        judul: "Peringatan Sistem",
        pesan: "Aplikasi akan mengalami pemeliharaan rutin nanti malam pukul 00:00.",
        tanggalNotif: new Date(Date.now() - 172800000).toISOString(), // 2 hari yang lalu
        isRead: false,
        isDeleted: false,
        deletedAt: null
    },
    {
        idNotif: "d4",
        judul: "Pesan Terhapus",
        pesan: "Ini adalah contoh notifikasi yang masuk ke tempat sampah.",
        tanggalNotif: new Date(Date.now() - 432000000).toISOString(), // 5 hari yang lalu
        isRead: true,
        isDeleted: true,
        deletedAt: new Date(Date.now() - 86400000).toISOString() // Dihapus 1 hari lalu
    }
];
// ------------------

// Helper hitung sisa hari masa recovery (Maksimal 15 Hari)
const hitungSisaHari = (isoString) => {
    if (!isoString) return 0;
    const tanggalHapus = new Date(isoString);
    const tanggalSekarang = new Date();
    const batasWaktu = tanggalHapus.getTime() + (15 * 24 * 60 * 60 * 1000);
    const selisihMilidetik = batasWaktu - tanggalSekarang.getTime();
    const sisaHari = Math.ceil(selisihMilidetik / (1000 * 60 * 60 * 24));
    return sisaHari > 0 ? sisaHari : 0;
};

const formatTanggal = (isoString) => {
    if (!isoString) return "-";
    return new Date(isoString).toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

export function NotifikasiPage({ route }) {
    const role = route?.params?.role || "Siswa"; 

    const [notifikasi, setNotifikasi] = useState([]);
    const [filter, setFilter] = useState("semua"); // semua | belum | sudah | terhapus
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    const fetchNotifikasi = useCallback(async () => {
        setLoading(true);
        try {
            const res = await NotifikasiResponse.getAll();
            const finalData = Array.isArray(res) ? res : res?.data ?? [];
            
            // Cek jika data dari server kosong, gunakan dummy
            if (finalData.length === 0) {
                console.log("Data kosong dari server, menggunakan data dummy.");
                setNotifikasi(dummyData);
            } else {
                setNotifikasi(finalData);
            }
        } catch (err) {
            console.error("Error Fetch Notifikasi:", err);
            // Melempar exception, gunakan dummy
            Alert.alert("Info", "Gagal terhubung ke server. Menggunakan data simulasi (Dummy).");
            setNotifikasi(dummyData);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchNotifikasi();
    }, [fetchNotifikasi]);

    const handleMarkAsRead = async (id) => {
        try {
            // Uncomment baris di bawah jika API sudah siap
            // await NotifikasiResponse.markAsRead(id);
            setNotifikasi(prev =>
                prev.map(n => n.idNotif === id ? { ...n, isRead: true } : n)
            );
        } catch (err) {
            console.error(err);
            Alert.alert("Error", "Gagal menandai telah dibaca.");
        }
    };

    const handleMarkAllAsRead = async () => {
        if (unreadCount === 0 || actionLoading) return;
        setActionLoading(true);
        try {
            // Uncomment baris di bawah jika API sudah siap
            // await NotifikasiResponse.markAllAsRead();
            setNotifikasi(prev => prev.map(n => (!n.isDeleted ? { ...n, isRead: true } : n)));
            Alert.alert("Sukses", "Semua notifikasi telah ditandai dibaca.");
        } catch (err) {
            console.error(err);
            Alert.alert("Error", "Gagal memperbarui semua status data.");
        } finally {
            setActionLoading(false);
        }
    };

    // Soft Delete (Masuk Sampah)
    const handleDelete = (id) => {
        Alert.alert(
            "Hapus Notifikasi",
            "Pindahkan notifikasi ini ke tempat sampah? (Bisa dipulihkan kembali dalam 15 hari)",
            [
                { text: "Batal", style: "cancel" },
                { 
                    text: "Hapus", 
                    style: "destructive", 
                    onPress: async () => {
                        try {
                            // Sesuaikan dengan API kamu, jika ada API softDelete panggil di sini
                            // await NotifikasiResponse.softDelete(id); 
                            
                            setNotifikasi(prev => prev.map(n => 
                                n.idNotif === id 
                                ? { ...n, isDeleted: true, deletedAt: new Date().toISOString() } 
                                : n
                            ));
                        } catch (err) {
                            console.error(err);
                            Alert.alert("Error", "Gagal menghapus data di server.");
                        }
                    }
                }
            ]
        );
    };

    // Recovery (Pulihkan dari Sampah)
    const handleRestore = (id) => {
        Alert.alert(
            "Pulihkan Notifikasi",
            "Kembalikan notifikasi ini ke daftar utama?",
            [
                { text: "Batal", style: "cancel" },
                { 
                    text: "Pulihkan", 
                    onPress: async () => {
                        try {
                            // Sesuaikan dengan API kamu, misal: await NotifikasiResponse.restore(id);
                            
                            setNotifikasi(prev => prev.map(n => 
                                n.idNotif === id 
                                ? { ...n, isDeleted: false, deletedAt: null } 
                                : n
                            ));
                        } catch (err) {
                            console.error(err);
                            Alert.alert("Error", "Gagal memulihkan data di server.");
                        }
                    }
                }
            ]
        );
    };

    // Filter Notifikasi yang masih valid (belum lewat 15 hari di sampah)
    const validNotifikasi = useMemo(() => notifikasi.filter((n) => {
        if (n.isDeleted && n.deletedAt) return hitungSisaHari(n.deletedAt) > 0;
        return true;
    }), [notifikasi]);

    const unreadCount = validNotifikasi.filter(n => !n.isRead && !n.isDeleted).length;
    
    // Terapkan Filter Tab
    const filteredData = validNotifikasi.filter(n => {
        if (filter === "belum") return !n.isRead && !n.isDeleted;
        if (filter === "sudah") return n.isRead && !n.isDeleted;
        if (filter === "terhapus") return n.isDeleted;
        return !n.isDeleted; // default 'semua'
    });

    const renderNotifItem = ({ item }) => {
        const isUnread = !item.isRead;
        const isDeleted = item.isDeleted;

        return (
            <View style={[
                styles.notifContainer, 
                { 
                    backgroundColor: isDeleted ? '#f4f4f4' : (isUnread ? '#fff8f0' : HappyHuesTheme.main),
                    borderColor: isDeleted ? '#a0a0a0' : (isUnread ? HappyHuesTheme.highlight : HappyHuesTheme.stroke),
                    shadowColor: isDeleted ? '#a0a0a0' : (isUnread ? HappyHuesTheme.highlight : HappyHuesTheme.stroke),
                    elevation: isDeleted ? 2 : (isUnread ? 6 : 3),
                    opacity: isDeleted ? 0.85 : 1
                }
            ]}>
                <View style={[
                    styles.dot, 
                    { 
                        backgroundColor: isDeleted ? '#a0a0a0' : (isUnread ? HappyHuesTheme.secondary : 'transparent'),
                        borderColor: isDeleted ? '#a0a0a0' : (isUnread ? HappyHuesTheme.secondary : HappyHuesTheme.stroke)
                    }
                ]} />

                <View style={styles.textContainer}>
                    <View style={styles.headerItem}>
                        <Text style={[styles.judulText, { color: isDeleted ? '#666' : HappyHuesTheme.stroke }]}>
                            {item.judul} {isDeleted && <Text style={{ color: HappyHuesTheme.secondary, fontSize: 10 }}>(TRASH)</Text>}
                        </Text>
                        <Text style={styles.tanggalText}>🕐 {formatTanggal(item.tanggalNotif)}</Text>
                    </View>
                    
                    <Text style={[styles.pesanText, { color: isDeleted ? '#777' : HappyHuesTheme.stroke }]}>
                        {item.pesan}
                    </Text>

                    {isDeleted && (
                        <Text style={styles.recoveryText}>
                            ⏰ Masih bisa dipulihkan dalam {hitungSisaHari(item.deletedAt)} hari
                        </Text>
                    )}

                    <View style={styles.actionRow}>
                        {isDeleted ? (
                            <TouchableOpacity 
                                style={[styles.miniButton, { backgroundColor: HappyHuesTheme.highlight }]} 
                                onPress={() => handleRestore(item.idNotif)}
                            >
                                <Text style={styles.miniButtonText}>🔄 Pulihkan</Text>
                            </TouchableOpacity>
                        ) : (
                            <>
                                {isUnread && (
                                    <TouchableOpacity 
                                        style={[styles.miniButton, { backgroundColor: HappyHuesTheme.tertiary }]} 
                                        onPress={() => handleMarkAsRead(item.idNotif)}
                                    >
                                        <Text style={styles.miniButtonText}>✓ Dibaca</Text>
                                    </TouchableOpacity>
                                )}
                                <TouchableOpacity 
                                    style={[styles.miniButton, { backgroundColor: HappyHuesTheme.secondary }]} 
                                    onPress={() => handleDelete(item.idNotif)}
                                >
                                    <Text style={styles.miniButtonText}>🗑️ Hapus</Text>
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.headerCard}>
                <Text style={styles.screenTitle}>
                    🔔 NOTIFIKASI {unreadCount > 0 ? `(${unreadCount})` : ''}
                </Text>
                
                <View style={styles.tabContainer}>
                    {['semua', 'belum', 'sudah', 'terhapus'].map((type) => (
                        <TouchableOpacity
                            key={type}
                            onPress={() => setFilter(type)}
                            style={[
                                styles.tabButton,
                                { backgroundColor: filter === type ? HappyHuesTheme.highlight : HappyHuesTheme.main }
                            ]}
                        >
                            <Text style={[
                                styles.tabButtonText,
                                { color: filter === type ? HappyHuesTheme.buttonText : HappyHuesTheme.stroke }
                            ]} numberOfLines={1}>
                                {type === 'semua' ? 'Semua' : type === 'belum' ? 'Belum' : type === 'sudah' ? 'Sudah' : 'Sampah'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <View style={{ gap: 5, marginTop: 10 }}>
                    <BrutalistButton 
                        label={actionLoading ? "MEMPROSES..." : "✓ TANDAI SEMUA DIBACA"} 
                        onPress={handleMarkAllAsRead} 
                        type="primary"
                        disabled={unreadCount === 0 || actionLoading || filter === 'terhapus'}
                    />
                    <BrutalistButton 
                        label="🔄 REFRESH DATA" 
                        onPress={fetchNotifikasi} 
                        type="secondary"
                        disabled={loading}
                    />
                </View>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color={HappyHuesTheme.button} style={{ marginTop: 40 }} />
            ) : filteredData.length === 0 ? (
                <View style={styles.emptyState}>
                    <Text style={{ fontSize: 50, marginBottom: 10 }}>{filter === 'terhapus' ? '🗑️' : '🔔'}</Text>
                    <Text style={styles.emptyText}>Tidak Ada Notifikasi</Text>
                </View>
            ) : (
                <FlatList
                    data={filteredData}
                    keyExtractor={(item, index) => item?.idNotif?.toString() || index.toString()}
                    renderItem={renderNotifItem}
                    contentContainerStyle={styles.listContent}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#e8e4e1' },
    headerCard: { padding: 15, backgroundColor: 'white', borderBottomWidth: 4, borderColor: HappyHuesTheme.stroke },
    screenTitle: { fontSize: 20, fontWeight: '900', color: HappyHuesTheme.stroke, marginBottom: 15 },
    tabContainer: { flexDirection: 'row', gap: 6, marginBottom: 10 },
    tabButton: {
        flex: 1,
        paddingVertical: 8,
        paddingHorizontal: 2,
        borderWidth: 2,
        borderColor: HappyHuesTheme.stroke,
        alignItems: 'center',
    },
    tabButtonText: { fontWeight: '900', textTransform: 'uppercase', fontSize: 10 },
    listContent: { padding: 15, paddingBottom: 30 },
    notifContainer: {
        flexDirection: 'row',
        padding: 15,
        borderWidth: 3,
        marginBottom: 12,
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 0,
    },
    dot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginTop: 4,
        marginRight: 12,
        borderWidth: 1,
    },
    textContainer: { flex: 1 },
    headerItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: 5 },
    judulText: { fontWeight: '900', fontSize: 14, textTransform: 'uppercase', flex: 1 },
    tanggalText: { fontSize: 11, color: HappyHuesTheme.paragraph, fontWeight: 'bold', marginLeft: 8 },
    pesanText: { fontSize: 13, lineHeight: 18, marginBottom: 10 },
    recoveryText: { fontSize: 11, color: HappyHuesTheme.secondary, fontWeight: 'bold', marginBottom: 10, fontStyle: 'italic' },
    actionRow: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end' },
    miniButton: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderWidth: 2,
        borderColor: HappyHuesTheme.stroke,
    },
    miniButtonText: { color: 'white', fontWeight: '900', fontSize: 11, textTransform: 'uppercase' },
    emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
    emptyText: { fontWeight: '900', fontSize: 16, color: HappyHuesTheme.paragraph, textTransform: 'uppercase' }
});