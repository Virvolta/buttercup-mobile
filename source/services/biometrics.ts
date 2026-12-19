import EventEmitter from "eventemitter3";
import ReactNativeBiometrics from "react-native-biometrics";
import { VaultSourceID } from "buttercup";
import { getSecureStorage } from "./storage";

interface KeychainCredentials {
    [sourceID: string]: string;
}

const TOUCH_UNLOCK_CRED_KEY = "@@touchunlock";

let __ee: EventEmitter = null;

const rnBiometrics = new ReactNativeBiometrics({
    allowDeviceCredentials: false
});

export async function authenticateBiometrics(): Promise<boolean> {
    const { available } = await rnBiometrics.isSensorAvailable();
    if (!available) {
        // Capteur absent ou aucune donnée biométrique enregistrée :
        // repli sur le mot de passe (même comportement que NOT_ENROLLED avant).
        return false;
    }
    const { success, error } = await rnBiometrics.simplePrompt({
        promptMessage: "To unlock the selected vault"
    });
    if (success) {
        return true;
    }
    throw new Error(error || "Biometric authentication failed");
}

export async function biometricsAvailable(): Promise<boolean> {
    try {
        const { available, biometryType } = await rnBiometrics.isSensorAvailable();
        return Boolean(available && biometryType);
    } catch (err) {
        return false;
    }
}

export async function biometicsEnabledForSource(sourceID: VaultSourceID): Promise<boolean> {
    const keychainCreds = await getBiometricCredentials();
    return keychainCreds.hasOwnProperty(sourceID);
}

export async function disableBiometicsForSource(sourceID: VaultSourceID): Promise<void> {
    const creds = await getBiometricCredentials();
    delete creds[sourceID];
    await setBiometricCredentials(creds);
    getBiometricEvents().emit(`biometrics-changed:${sourceID}`, { state: "disabled" });
}

export async function enableBiometricsForSource(
    sourceID: VaultSourceID,
    password: string
): Promise<void> {
    await setSourcePassword(sourceID, password);
    getBiometricEvents().emit(`biometrics-changed:${sourceID}`, { state: "enabled" });
}

async function getBiometricCredentials(): Promise<KeychainCredentials> {
    const keychainCreds = (await getSecureStorage().getItem(
        TOUCH_UNLOCK_CRED_KEY
    )) as KeychainCredentials;
    return typeof keychainCreds === "object" && keychainCreds !== null ? keychainCreds : {};
}

export async function getBiometricCredentialsForSource(sourceID: VaultSourceID): Promise<string> {
    const creds = await getBiometricCredentials();
    return creds[sourceID] || null;
}

export function getBiometricEvents(): EventEmitter {
    if (!__ee) {
        __ee = new EventEmitter();
    }
    return __ee;
}

async function setBiometricCredentials(credentials: KeychainCredentials) {
    await getSecureStorage().setItem(TOUCH_UNLOCK_CRED_KEY, credentials);
}

async function setSourcePassword(sourceID: VaultSourceID, password: string): Promise<void> {
    const creds = await getBiometricCredentials();
    await setBiometricCredentials({
        ...creds,
        [sourceID]: password
    });
}

/**
 * Update the stored biometric credential for a source after a master password change.
 * Returns true if biometrics was enabled for this source (credential replaced).
 * Returns false if no biometric setup existed for this source.
 * No prompt: the user has just proven knowledge of the old password.
 */
export async function updateBiometricPasswordForSource(
    sourceID: VaultSourceID,
    newPassword: string
): Promise<boolean> {
    const keychainCreds = await getBiometricCredentials();
    if (!keychainCreds.hasOwnProperty(sourceID)) {
        return false;
    }
    await setBiometricCredentials({
        ...keychainCreds,
        [sourceID]: newPassword
    });
    getBiometricEvents().emit(`biometrics-changed:${sourceID}`, { state: "updated" });
    return true;
}
