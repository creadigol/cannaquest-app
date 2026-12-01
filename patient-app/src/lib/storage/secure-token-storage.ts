import * as SecureStore from 'expo-secure-store';

const REFRESH_TOKEN_KEY = 'patient_portal.refresh_token';
const REMEMBER_TOKEN_KEY = 'patient_portal.remember_token';
const REMEMBER_ME_FLAG_KEY = 'patient_portal.remember_me';

const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export function getRefreshToken() {
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY, SECURE_OPTIONS);
}

export async function setRefreshToken(token: string) {
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token, SECURE_OPTIONS);
}

export async function clearRefreshToken() {
  await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY, SECURE_OPTIONS);
}

export function getRememberToken() {
  return SecureStore.getItemAsync(REMEMBER_TOKEN_KEY, SECURE_OPTIONS);
}

export async function setRememberToken(token: string) {
  await SecureStore.setItemAsync(REMEMBER_TOKEN_KEY, token, SECURE_OPTIONS);
}

export async function clearRememberToken() {
  await SecureStore.deleteItemAsync(REMEMBER_TOKEN_KEY, SECURE_OPTIONS);
}

export function getRememberMePreference() {
  return SecureStore.getItemAsync(REMEMBER_ME_FLAG_KEY, SECURE_OPTIONS);
}

export async function setRememberMePreference(enabled: boolean) {
  await SecureStore.setItemAsync(REMEMBER_ME_FLAG_KEY, enabled ? 'true' : 'false', SECURE_OPTIONS);
}

export async function clearRememberMePreference() {
  await SecureStore.deleteItemAsync(REMEMBER_ME_FLAG_KEY, SECURE_OPTIONS);
}
