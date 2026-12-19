import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    PermissionsAndroid,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    View
} from "react-native";
import {
    Button,
    Card,
    IndexPath,
    Layout,
    Select,
    SelectItem,
    Text,
    Toggle
} from "@ui-kitten/components";
import { useSingleState } from "react-obstate";
import ms from "ms";
import { VAULT } from "../../state/vault";
import { TextPrompt } from "../prompts/TextPrompt";
import { TwoFieldPrompt } from "../prompts/TwoFieldPrompt";
import { ConfirmPrompt } from "../prompts/ConfirmPrompt";
import { useTabFocusState } from "../../hooks/vaultTab";
import { useBiometricsAvailable, useBiometricsEnabledForSource } from "../../hooks/biometrics";
import { useVaultConfiguration } from "../../hooks/config";
import { notifyError, notifySuccess } from "../../library/notifications";
import { setBusyState } from "../../services/busyState";
import { AutoFillBridge } from "../../services/autofillBridge";
import {
    authenticateBiometrics,
    disableBiometicsForSource,
    enableBiometricsForSource,
    updateBiometricPasswordForSource
} from "../../services/biometrics";
import {
    processEasyAccessOTPsForSource,
    verifySourcePassword,
    exportSourceEncrypted,
    getSourceFormat,
    convertVaultFormatAToB,
    changeSourceMasterPassword
} from "../../services/buttercup";
import { VaultFormatID } from "buttercup";
import { writePasswordChangeBackup } from "../../services/backup";
import { updateVaultConfig, VaultConfiguration } from "../../services/config";
import {
    removeCredentialsForVault,
    storeAutofillCredentials,
    setSourcePassword
} from "../../services/intermediateCredentials";
import { VAULT_AUTOLOCK_OPTIONS } from "../../symbols";
import { ImportExportCard } from "../settings/ImportExportCard";

const styles = StyleSheet.create({
    longLayout: {
        flex: 1,
        flexDirection: "column",
        alignItems: "stretch",
        justifyContent: "flex-start"
    },
    longLayoutText: {
        marginBottom: 8
    },
    settingCard: {
        marginHorizontal: 10,
        marginTop: 6,
        marginBottom: 6
    },
    settingHeaderView: {
        padding: 10
    },
    switchLayout: {
        flex: 1,
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between"
    },
    switchLayoutText: {
        flex: 1
    }
});

function VaultSettingHeader({ subtitle = null, title }) {
    return (
        <View style={styles.settingHeaderView}>
            <Text category="h6">{title}</Text>
            {subtitle && <Text category="s1">{subtitle}</Text>}
        </View>
    );
}

export function VaultSettingsScreen() {
    useTabFocusState("settings", "Vault Settings");
    const [currentSource] = useSingleState(VAULT, "currentSource");
    const vaultConfig = useVaultConfiguration(currentSource);
    // **
    // ** Config items
    // **
    const handleUpdateConfig = useCallback(
        async (config: VaultConfiguration) => {
            try {
                await updateVaultConfig(currentSource, {
                    ...config
                });
            } catch (err) {
                console.error(err);
                notifyError("Failed updating configuration", err.message);
            }
        },
        [currentSource]
    );
    const vaultAutoLockCurrentIndex = useMemo<number>(() => {
        const index = VAULT_AUTOLOCK_OPTIONS.findIndex(
            item =>
                (item.delay && ms(item.delay) === vaultConfig.autoLockTime) ||
                (!item.enabled && !vaultConfig.autoLockEnabled)
        );
        return index === -1 ? 0 : index;
    }, [vaultConfig]);
    // **
    // ** Master Password
    // **
    const [masterPasswordChangeVisible, setMasterPasswordChangeVisible] = useState(false);
    // Result state set after password change for potential display (currently informational only)
    const [_masterPasswordResult, _setMasterPasswordResult] = useState<{
        ok: boolean;
        backupPath?: string;
        biometrics?: string;
    } | null>(null);
    const handleMasterPasswordChange = useCallback(
        async (currentPwd: string, newPwd: string) => {
            setMasterPasswordChangeVisible(false);
            setBusyState("Changing master password");
            try {
                // 1. Vérifier le mot de passe actuel
                const passwordValid = await verifySourcePassword(currentSource, currentPwd);
                if (!passwordValid) {
                    setBusyState(null);
                    notifyError("Invalid password", "The current password is incorrect.");
                    return;
                }
                // 2. Le nouveau mdp doit être non vide et différent
                if (!newPwd || newPwd.length < 4) {
                    setBusyState(null);
                    notifyError("Weak password", "New password must be at least 4 characters.");
                    return;
                }
                if (newPwd === currentPwd) {
                    setBusyState(null);
                    notifyError("Same password", "New password must differ from the current one.");
                    return;
                }
                // 3. Backup chiffré avec l'ancien mot de passe
                const backupContent = await exportSourceEncrypted(currentSource, currentPwd);
                const backupPath = await writePasswordChangeBackup(currentSource, backupContent);
                // 4. Changer le mot de passe maître
                await changeSourceMasterPassword(currentSource, currentPwd, newPwd);
                // 5. Mettre à jour les credentials biométriques si activés
                let biometricsUpdated = false;
                try {
                    biometricsUpdated = await updateBiometricPasswordForSource(
                        currentSource,
                        newPwd
                    );
                } catch (biometErr) {
                    console.error("Failed updating biometric password:", biometErr);
                    await disableBiometicsForSource(currentSource).catch(e2 => console.error(e2));
                }
                // 6. Stocker le nouveau mdp pour autofill + refresh cache
                setSourcePassword(currentSource, newPwd);
                await storeAutofillCredentials(currentSource);

                setBusyState(null);
                notifySuccess("Password changed", `Backup saved at: ${backupPath}`);
                _setMasterPasswordResult({
                    ok: true,
                    backupPath,
                    biometrics: biometricsUpdated ? "updated" : "none"
                });
            } catch (err) {
                setBusyState(null);
                console.error(err);
                notifyError("Failed changing password", err.message);
            }
        },
        [currentSource]
    );
    // **
    // ** Vault Format
    // **
    const [vaultFormat, setVaultFormat] = useState<VaultFormatID.A | VaultFormatID.B | null>(null);
    const [formatUpgradeConfirmVisible, setFormatUpgradeConfirmVisible] = useState(false);
    const handleFormatUpgrade = useCallback(async () => {
        setFormatUpgradeConfirmVisible(false);
        setBusyState("Upgrading vault format");
        try {
            await convertVaultFormatAToB(currentSource);
            setVaultFormat(VaultFormatID.B);
            setBusyState(null);
            notifySuccess("Format upgraded", "Vault successfully upgraded to format B");
        } catch (err) {
            setBusyState(null);
            console.error(err);
            notifyError("Format upgrade failed", err.message);
        }
    }, [currentSource]);
    // Chargement du format au montage / quand currentSource change
    useEffect(() => {
        if (!currentSource) return;
        getSourceFormat(currentSource)
            .then(fmt => setVaultFormat(fmt))
            .catch(() => {});
    }, [currentSource]);
    // **
    // ** Biometrics
    // **
    const biometricsAvailable = useBiometricsAvailable();
    const biometricsEnabled = useBiometricsEnabledForSource(currentSource);
    const [verifyingBiometricsPassword, setVerifyingBiometricsPassword] = useState(false);
    const handleDisablingBiometrics = useCallback(() => {
        setBusyState("Saving biometrics state");
        disableBiometicsForSource(currentSource)
            .then(() => {
                setBusyState(null);
                notifySuccess(
                    "Biometrics disabled",
                    "Successfully disabled biometrics for the current vault"
                );
            })
            .catch(err => {
                setBusyState(null);
                console.error(err);
                notifyError("Failed disabling biometrics", err.message);
            });
    }, [currentSource]);
    const handleEnablingBiometrics = useCallback(
        (vaultPassword: string) => {
            setVerifyingBiometricsPassword(false);
            setBusyState("Verifying vault password");
            verifySourcePassword(currentSource, vaultPassword)
                .then(passwordValid => {
                    if (!passwordValid) {
                        throw new Error("Vault password invalid");
                    }
                    setBusyState("Saving biometrics state");
                    return enableBiometricsForSource(currentSource, vaultPassword);
                })
                .then(() => {
                    setBusyState(null);
                    notifySuccess(
                        "Biometrics enabled",
                        "Successfully enabled biometrics for the current vault"
                    );
                })
                .catch(err => {
                    setBusyState(null);
                    console.error(err);
                    notifyError("Failed enabling biometrics", err.message);
                });
        },
        [currentSource]
    );
    const handleBiometricsAuthentication = useCallback(() => {
        authenticateBiometrics()
            .then(succeeded => {
                if (!succeeded) {
                    throw new Error("Biometrics not available");
                }
                setVerifyingBiometricsPassword(true);
            })
            .catch(err => {
                console.error(err);
                notifyError("Failed validating biometrics", err.message);
            });
    }, []);
    const handleBiometricsStateChange = useCallback(
        (isChecked: boolean) => {
            if (isChecked) {
                handleBiometricsAuthentication();
            } else {
                handleDisablingBiometrics();
            }
        },
        [handleBiometricsAuthentication, handleDisablingBiometrics]
    );
    // **
    // ** Easy OTPs
    // **
    const handleEasyOTPsActivation = useCallback(
        async (activated: boolean) => {
            try {
                await processEasyAccessOTPsForSource(currentSource, activated);
            } catch (err) {
                console.error(err);
                notifyError("Failed apply OTP setting", err.message);
            }
        },
        [currentSource]
    );
    const handleEasyOTPsChange = useCallback(
        (isChecked: boolean) => {
            handleEasyOTPsActivation(isChecked)
                .then(() => {
                    handleUpdateConfig({
                        ...vaultConfig,
                        otpAlwaysAvailable: isChecked
                    });
                })
                .catch(err => {
                    console.error(err);
                    notifyError("Failed modifying OTP setting", err.message);
                });
        },
        [handleEasyOTPsActivation, handleUpdateConfig, vaultConfig]
    );
    // **
    // ** Autofill
    // **
    const handleAutofillActivation = useCallback(
        async (activated: boolean): Promise<void> => {
            if (activated) {
                if (Platform.OS === "android" && Platform.Version < 29) {
                    const grantedStatus = await PermissionsAndroid.requestMultiple([
                        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
                        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE
                    ]);
                    const writeGranted =
                        grantedStatus["android.permission.WRITE_EXTERNAL_STORAGE"] ===
                        PermissionsAndroid.RESULTS.GRANTED;
                    const readGranted =
                        grantedStatus["android.permission.READ_EXTERNAL_STORAGE"] ===
                        PermissionsAndroid.RESULTS.GRANTED;
                    if (!writeGranted || !readGranted) {
                        notifyError(
                            "Permissions not granted",
                            "Extra permissions required before Auto-fill can be enabled"
                        );
                        return;
                    }
                }
                const isAutofillProviderSet = await AutoFillBridge.getAutoFillSystemStatus();
                if (!isAutofillProviderSet) {
                    await AutoFillBridge.openAutoFillSystemSettings();
                }
                await storeAutofillCredentials(currentSource, true);
            } else {
                await removeCredentialsForVault(currentSource);
            }
        },
        [currentSource]
    );
    const handleAutofillEnableChange = useCallback(
        (isChecked: boolean) => {
            handleAutofillActivation(isChecked)
                .then(() => {
                    handleUpdateConfig({
                        ...vaultConfig,
                        autofill: isChecked
                    });
                })
                .catch(err => {
                    console.error(err);
                    notifyError("Failed modifying autofill setting", err.message);
                });
        },
        [handleAutofillActivation, handleUpdateConfig, vaultConfig]
    );
    // **
    // ** Render
    // **
    return (
        <SafeAreaView style={{ flex: 1 }}>
            <Layout style={{ flex: 1 }} level="2">
                <ScrollView>
                    {/* Password Auto-fill */}
                    <Card
                        header={props => (
                            <VaultSettingHeader
                                {...props}
                                title="Password Auto-fill"
                                subtitle="Automatically fill login forms/prompts"
                            />
                        )}
                        style={styles.settingCard}
                    >
                        <Layout style={styles.switchLayout}>
                            <Text style={styles.switchLayoutText}>
                                Enable automatic login form filling using this vault.
                            </Text>
                            <Toggle
                                checked={
                                    !AutoFillBridge.DEVICE_SUPPORTS_AUTOFILL
                                        ? false
                                        : vaultConfig.autofill
                                }
                                disabled={!AutoFillBridge.DEVICE_SUPPORTS_AUTOFILL}
                                onChange={handleAutofillEnableChange}
                            >
                                {vaultConfig.autofill ? "Enabled" : "Disabled"}
                            </Toggle>
                        </Layout>
                    </Card>
                    {/* Biometric Unlock */}
                    <Card
                        header={props => (
                            <VaultSettingHeader
                                {...props}
                                title="Biometric Unlock"
                                subtitle="Touch/Face vault unlocking"
                            />
                        )}
                        style={styles.settingCard}
                    >
                        <Layout style={styles.switchLayout}>
                            <Text style={styles.switchLayoutText}>
                                Enable touch/face unlock for this vault.
                            </Text>
                            <Toggle
                                checked={biometricsEnabled}
                                disabled={!biometricsAvailable}
                                onChange={handleBiometricsStateChange}
                            >
                                {biometricsAvailable
                                    ? biometricsEnabled
                                        ? "Enabled"
                                        : "Disabled"
                                    : "Unavailable"}
                            </Toggle>
                        </Layout>
                    </Card>
                    {/* Master Password */}
                    <Card
                        header={props => (
                            <VaultSettingHeader
                                {...props}
                                title="Master Password"
                                subtitle="Change the vault password"
                            />
                        )}
                        style={styles.settingCard}
                    >
                        <Layout style={styles.switchLayout}>
                            <Text style={styles.switchLayoutText}>
                                Change the master password for this vault. A local encrypted backup
                                is created first.
                            </Text>
                            <Button
                                onPress={() => setMasterPasswordChangeVisible(true)}
                                status="basic"
                            >
                                Change Password
                            </Button>
                        </Layout>
                    </Card>
                    {/* Auto Lock */}
                    <Card
                        header={props => (
                            <VaultSettingHeader
                                {...props}
                                title="Auto Lock"
                                subtitle="Automatic vault locking after delay"
                            />
                        )}
                        style={styles.settingCard}
                    >
                        <Layout style={styles.longLayout}>
                            <Text style={styles.longLayoutText}>
                                Set current vault automatic lock time.
                            </Text>
                            <Select
                                label="Vault auto lock time"
                                selectedIndex={new IndexPath(vaultAutoLockCurrentIndex)}
                                onSelect={(index: IndexPath) =>
                                    handleUpdateConfig({
                                        ...vaultConfig,
                                        autoLockEnabled: VAULT_AUTOLOCK_OPTIONS[index.row].enabled,
                                        autoLockTime: VAULT_AUTOLOCK_OPTIONS[index.row].enabled
                                            ? ms(VAULT_AUTOLOCK_OPTIONS[index.row].delay)
                                            : null
                                    })
                                }
                                value={VAULT_AUTOLOCK_OPTIONS[vaultAutoLockCurrentIndex].title}
                            >
                                {VAULT_AUTOLOCK_OPTIONS.map(option => (
                                    <SelectItem key={option.title} title={option.title} />
                                ))}
                            </Select>
                        </Layout>
                    </Card>
                    {/* Easy OTP Codes */}
                    <Card
                        header={props => (
                            <VaultSettingHeader
                                {...props}
                                title="Easy OTP Codes"
                                subtitle="Show OTPs from this vault on the home screen"
                            />
                        )}
                        style={styles.settingCard}
                    >
                        <Layout style={styles.switchLayout}>
                            <Text style={styles.switchLayoutText}>
                                Show all available OTP codes from this vault on the home screen.
                            </Text>
                            <Toggle
                                checked={vaultConfig.otpAlwaysAvailable}
                                onChange={handleEasyOTPsChange}
                            >
                                {vaultConfig.otpAlwaysAvailable ? "Enabled" : "Disabled"}
                            </Toggle>
                        </Layout>
                    </Card>
                    {/* Vault Format */}
                    <Card
                        header={props => (
                            <VaultSettingHeader
                                {...props}
                                title="Vault Format"
                                subtitle={
                                    vaultFormat === "a"
                                        ? "Currently: Format A"
                                        : vaultFormat === "b"
                                          ? "Currently: Format B"
                                          : "Currently: Unknown"
                                }
                            />
                        )}
                        style={styles.settingCard}
                    >
                        <Layout style={styles.longLayout}>
                            <Text style={styles.longLayoutText}>
                                Format B offers improved security and features. Upgrade when
                                convenient -- Format A vaults remain readable.
                            </Text>
                            {vaultFormat === "a" && (
                                <Button
                                    onPress={() => setFormatUpgradeConfirmVisible(true)}
                                    status="warning"
                                >
                                    Upgrade to Format B
                                </Button>
                            )}
                            {vaultFormat === "b" && (
                                <Text category="c1" status="success">
                                    Already using Format B
                                </Text>
                            )}
                            {!vaultFormat && (
                                <Text category="c1" status="info">
                                    Loading...
                                </Text>
                            )}
                        </Layout>
                    </Card>
                    {/* Import / Export */}
                    <ImportExportCard sourceID={currentSource} />
                </ScrollView>
            </Layout>
            {/* Prompts / Modals */}
            <TextPrompt
                cancelable
                onCancel={() => setVerifyingBiometricsPassword(false)}
                onSubmit={handleEnablingBiometrics}
                password
                prompt="Verify password"
                submitText="Verify"
                visible={verifyingBiometricsPassword}
            />
            <TwoFieldPrompt
                cancelable
                onCancel={() => setMasterPasswordChangeVisible(false)}
                onSubmit={handleMasterPasswordChange}
                placeholderCurrent="Current password"
                placeholderNew="New password"
                prompt="Change Master Password"
                submitText="Change"
                visible={masterPasswordChangeVisible}
            />
            <ConfirmPrompt
                cancelable
                onCancel={() => setFormatUpgradeConfirmVisible(false)}
                onConfirm={handleFormatUpgrade}
                prompt="This will convert the vault to Format B. Ensure you have a backup before proceeding."
                confirmText="Upgrade"
                title="Upgrade Vault Format"
                visible={formatUpgradeConfirmVisible}
            />
        </SafeAreaView>
    );
}
