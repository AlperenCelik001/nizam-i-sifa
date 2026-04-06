import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';

const OFFLINE_QUEUE_KEY = '@sifa_offline_queue';

export const saveToOfflineQueue = async (data) => {
    try {
        const existingQueueJSON = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
        const existingQueue = existingQueueJSON ? JSON.parse(existingQueueJSON) : [];

        existingQueue.push({
            ...data,
            timestamp: new Date().toISOString(),
            id: Math.random().toString(36).substring(7)
        });

        await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(existingQueue));
        console.log('Veri çevrimdışı kuyruğa kaydedildi.');
        return true;
    } catch (error) {
        console.error('Çevrimdışı kaydetme hatası:', error);
        return false;
    }
};

export const syncOfflineData = async () => {
    try {
        const existingQueueJSON = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
        if (!existingQueueJSON) return { success: true, count: 0 };

        const queue = JSON.parse(existingQueueJSON);
        if (queue.length === 0) return { success: true, count: 0 };

        console.log(`${queue.length} öğe senkronize ediliyor...`);

        let successCount = 0;
        const failedItems = [];

        for (const item of queue) {
            try {
                // We will send to process endpoint
                const response = await api.post('/api/v1/reports/process', item);
                if (response.status === 200 || response.status === 201) {
                    successCount++;
                } else {
                    failedItems.push(item);
                }
            } catch (err) {
                console.error('Senkronizasyon hatası (öğe):', err);
                failedItems.push(item);
            }
        }

        // Update queue with failed items
        if (failedItems.length > 0) {
            await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(failedItems));
        } else {
            await AsyncStorage.removeItem(OFFLINE_QUEUE_KEY);
        }

        return { success: true, count: successCount, failed: failedItems.length };
    } catch (error) {
        console.error('Genel senkronizasyon hatası:', error);
        return { success: false, error: error.message };
    }
};
