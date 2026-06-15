import * as SecureStore from 'expo-secure-store';
import { Alert } from 'react-native';

export const handleLogout = async (onLogoutReset) => {
    Alert.alert(
        "Logout",
        "Apakah Anda yakin ingin keluar?",
        [
            { text: "Batal", style: "cancel" },
            { 
                text: "Ya, Keluar", 
                onPress: async () => {
                    await SecureStore.deleteItemAsync('sebel_session');
                    await SecureStore.deleteItemAsync('sebel_role');
                    
                    if (onLogoutReset) onLogoutReset(); 
                }
            }
        ]
    );
};