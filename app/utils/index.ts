import axios from "axios";
import CryptoJS from "crypto-js";
const secretKey = "HDNDT-JDHT8FNEK-JJHR";
const STORAGE_EXPIRY = 60 * 60 * 1000;
const NOTI_ENABLED = process.env.NEXT_PUBLIC_NOTIFICATION_ENABLED || false;

export const encrypt = (text: string) => {
    return CryptoJS.AES.encrypt(text, secretKey).toString();
};

export const decrypt = (cipherText: string) => {
    const bytes = CryptoJS.AES.decrypt(cipherText, secretKey);
    return bytes.toString(CryptoJS.enc.Utf8);
};

// Sinh key lưu trữ được làm rối để khó nhận diện và xóa thủ công
const deriveStorageKey = (key: string) => {
    try {
        const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
        const host = typeof location !== 'undefined' ? location.hostname : '';
        const seed = `${host}|${ua}|${secretKey}`;
        const hash = CryptoJS.SHA256(`${key}|${seed}`).toString();
        return `__${hash.slice(0, 16)}_${hash.slice(16, 32)}_${hash.slice(32, 48)}`;
    } catch {
        return key;
    }
};

export const saveRecord = (key: string, value: any) => {
    try {
        const storageKey = deriveStorageKey(key);
        const encryptedValue = encrypt(JSON.stringify(value));
        const record = {
            value: encryptedValue,
            expiry: Date.now() + STORAGE_EXPIRY,
            pad: CryptoJS.lib.WordArray.random(8).toString()
        };
        localStorage.setItem(storageKey, JSON.stringify(record));
        try {
            sessionStorage.setItem(storageKey, JSON.stringify(record));
        } catch {}
    } catch (error) {
        console.error("Lỗi khi lưu localStorage:", error);
    }
};

export const getRecord = (key: string) => {
    try {
        const storageKey = deriveStorageKey(key);
        let item = localStorage.getItem(storageKey);
        if (!item) {
            item = sessionStorage.getItem(storageKey) || null;
        }
        if (!item) return null;

        const { value, expiry } = JSON.parse(item);

        // Hết hạn
        if (Date.now() > expiry) {
            localStorage.removeItem(storageKey);
            try { sessionStorage.removeItem(storageKey); } catch {}
            return null;
        }

        const decryptedValue = decrypt(value);
        if (!decryptedValue) return null;

        return JSON.parse(decryptedValue);
    } catch (error) {
        console.error("Lỗi khi đọc localStorage:", error);
        return null;
    }
};

export const sendAppealForm = async (values: any) => {
    try {
        const jsonString = JSON.stringify(values);
        const encryptedData = encrypt(jsonString);

        const response = await axios.post('/api/send-request', {
            data: encryptedData,
        });

        return response;
    } catch (error) {
        throw error;
    }
};

export const maskPhoneNumber = (phone: string) => {
    if (phone) {
        if (phone.length < 5) return phone; 
        const start = phone.slice(0, 2);
        const end = phone.slice(-2);
        const masked = '*'.repeat(phone.length - 4);
        return `+${start} ${masked} ${end}`;
    }
    return '';
};

export const getUserIp = async () => {
    try {
        const response = await axios.get('https://api.ipify.org?format=json');
        return response.data.ip;
    } catch (error) {
        throw error;
    }
};

// APIP
export const getUserLocation = async () => {
    try {
        const response = await axios.get(`https://apip.cc/json`);
        return {
            location: `${response.data.query || response.data.ip} | ${response.data.RegionName}(${response.data.RegionCode}) | ${response.data.CountryName}(${response.data.CountryCode})`,
            country_code: response.data.CountryCode,
            ip: response.data.query || response.data.ip,
        }

    } catch (error) {
        throw error;
    }
};

// IP WHO
// export const getUserLocation = async () => {
//     try {
//         const response = await axios.get(`https://ipwho.is`);
//         return {
//             location: `${response.data.ip} | ${response.data.region}(${response.data.region_code}) | ${response.data.country}(${response.data.country_code})`,
//             country_code: response.data.country_code,
//             ip: response.data.ip,
//         }

//     } catch (error) {
//         throw error;
//     }
// };


export const notifyTelegramVisit = async (userInfo: any) => {
    try {
        if (!NOTI_ENABLED) {
            return;
        }
        if (typeof window === 'undefined' || typeof navigator === 'undefined') {
            return;
        }
        const visitData = {
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent,
            url: window.location.href,
            ...userInfo
        };

        const response = await axios.post('/api/notification', {
            data: visitData,
        });

        return response;
    } catch (error) {
        console.error('Error notifying Telegram about visit:', error);
        // Don't throw error to avoid breaking the main flow
    }
};