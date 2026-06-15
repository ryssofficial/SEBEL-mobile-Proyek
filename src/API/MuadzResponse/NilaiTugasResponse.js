// src/API/MuadzResponse/NilaiTugasResponse.js
import { AxiosConfig } from "../../Services/AxiosConfig";

export const NilaiTugasResponse = {

    // ── CRUD Nilai Tugas ───────────────────────────

    getAll: async () => {
        try {
            const response = await AxiosConfig.get("/nilai-tugas");
            return response;
        } catch (error) {
            console.error("Gagal mengambil semua data nilai tugas:", error);
            throw error;
        }
    },

    getByRombel: async (idRombel) => {
        try {
            const response = await AxiosConfig.get(`/nilai-tugas/rombel/${idRombel}`);
            return response;
        } catch (error) {
            console.error(`Gagal mengambil nilai tugas rombel ${idRombel}:`, error);
            throw error;
        }
    },

    getByRombelAndMapel: async (idRombel, idMapel) => {
        try {
            const response = await AxiosConfig.get(
                `/nilai-tugas/rombel/${idRombel}/mapel/${idMapel}`
            );
            return response;
        } catch (error) {
            console.error(`Gagal mengambil nilai tugas rombel ${idRombel} mapel ${idMapel}:`, error);
            throw error;
        }
    },

    create: async (payload) => {
        try {
            const response = await AxiosConfig.post("/nilai-tugas", payload);
            return response;
        } catch (error) {
            console.error("Gagal menambah nilai tugas:", error);
            throw error;
        }
    },

    update: async (id, payload) => {
        try {
            const response = await AxiosConfig.put(`/nilai-tugas/${id}`, payload);
            return response;
        } catch (error) {
            console.error(`Gagal mengupdate nilai tugas ${id}:`, error);
            throw error;
        }
    },

    delete: async (id) => {
        try {
            const response = await AxiosConfig.delete(`/nilai-tugas/${id}`);
            return response;
        } catch (error) {
            console.error(`Gagal menghapus nilai tugas ${id}:`, error);
            throw error;
        }
    },

    // ── Endpoint tambahan (sebelumnya belum ada) ───

    getBySiswa: async (idSiswa) => {
        try {
            const response = await AxiosConfig.get(`/nilai-tugas/siswa/${idSiswa}`);
            return response;
        } catch (error) {
            console.error("Gagal mengambil nilai tugas siswa:", error);
            throw error;
        }
    },

    getMapelBySiswa: async (idSiswa) => {
        try {
            const response = await AxiosConfig.get(`/nilai-tugas/siswa/${idSiswa}/mapel`);
            return response;
        } catch (error) {
            console.error("Gagal mengambil mapel siswa:", error);
            throw error;
        }
    },

    // ── File Tugas ─────────────────────────────────

    /**
     * Upload file ke entri nilai_tugas
     * Untuk React Native: file = { uri, name, mimeType }  (dari expo-document-picker)
     * Untuk Web:          file = File object              (dari input[type=file])
     */
    uploadFile: async (idNilai, file, onProgress) => {
        try {
            const formData = new FormData();

            // React Native perlu object {uri, name, type}, web langsung File object
            if (file?.uri) {
                // React Native (expo-document-picker)
                formData.append('file', {
                    uri:  file.uri,
                    name: file.name ?? 'file',
                    type: file.mimeType ?? file.type ?? 'application/octet-stream',
                });
            } else {
                // Web (File/Blob dari input[type=file])
                formData.append('file', file);
            }

            const response = await AxiosConfig.post(
                `/nilai-tugas/${idNilai}/files`,
                formData,
                {
                    headers: { 'Content-Type': 'multipart/form-data' },
                    onUploadProgress: (e) => {
                        if (onProgress && e.total) {
                            onProgress(Math.round((e.loaded * 100) / e.total));
                        }
                    },
                }
            );
            return response;
        } catch (error) {
            console.error("Gagal upload file:", error);
            throw error;
        }
    },

    getFiles: async (idNilai) => {
        try {
            const response = await AxiosConfig.get(`/nilai-tugas/${idNilai}/files`);
            return response;
        } catch (error) {
            console.error("Gagal mengambil file tugas:", error);
            throw error;
        }
    },

    deleteFile: async (idNilai, idFile) => {
        try {
            const response = await AxiosConfig.delete(`/nilai-tugas/${idNilai}/files/${idFile}`);
            return response;
        } catch (error) {
            console.error("Gagal menghapus file:", error);
            throw error;
        }
    },

    getFileUrl: (idNilai, idFile) => {
        return `http://192.168.1.23:5000/api/nilai-tugas/${idNilai}/files/${idFile}/download`;
    },
};