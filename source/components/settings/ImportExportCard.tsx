import React, { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Card, Layout, Text } from "@ui-kitten/components";
import { VaultSourceID } from "buttercup";
import { shareVaultCSV } from "../../services/exportVault";
import { IMPORT_FORMATS, importVaultFile } from "../../services/importVault";
import { useSingleState } from "react-obstate";
import { VAULT } from "../../state/vault";
import { getBusyState } from "../../services/busyState";
import { FilePickerModal } from "../prompts/FilePickerModal";

interface ImportExportCardProps {
    sourceID: VaultSourceID;
}

export function ImportExportCard({ sourceID }: ImportExportCardProps) {
    const [visibleSection, setVisibleSection] = useState<"export" | "import" | null>(null);
    const [importFormatIndex, setImportFormatIndex] = useState<number | null>(null);
    const [currentSource] = useSingleState(VAULT, "currentSource");
    const isCurrentSource = currentSource === sourceID;
    const busy = getBusyState();

    const handleExport = useCallback(async () => {
        try {
            await shareVaultCSV({ sourceID });
        } catch (e) {
            console.error(e);
        }
    }, [sourceID]);

    // Sélection du format → ouvre le picker de fichiers local ; le chemin
    // choisi (identifiant = chemin absolu côté LocalFileSystemInterface) est
    // passé à importVaultFile qui lit puis merge dans le coffre courant.
    const handleImportSelect = useCallback((formatIndex: number) => {
        setImportFormatIndex(formatIndex);
    }, []);
    const handleFilePicked = useCallback(
        (filePath: string) => {
            const formatIndex = importFormatIndex;
            setImportFormatIndex(null);
            importVaultFile(sourceID, filePath, formatIndex);
        },
        [sourceID, importFormatIndex]
    );
    const closePicker = useCallback(() => setImportFormatIndex(null), []);

    if (!isCurrentSource) {
        return null;
    }

    const isBusy = !!busy;

    return (
        <Card style={styles.card}>
            {/* Header / titre */}
            <View style={styles.headerContainer}>
                <Text style={styles.headerTitle}>Import & Export</Text>
            </View>
            {/* Section Export */}
            <View style={styles.section}>
                <Text style={styles.sectionLabel}>Export</Text>
                <Button
                    appearance="ghost"
                    onPress={handleExport}
                    disabled={isBusy}
                    status="primary"
                >
                    {"Export as CSV"}
                </Button>
            </View>

            {/* Section Import */}
            <View style={styles.section}>
                <Text style={styles.sectionLabel}>Import</Text>
                {visibleSection === "import" ? (
                    <Layout style={{ marginTop: 4, marginBottom: 8 }}>
                        {IMPORT_FORMATS.map(fmt => (
                            <Button
                                key={`${fmt.name}-${fmt.extension}`}
                                appearance="ghost"
                                onPress={() => handleImportSelect(IMPORT_FORMATS.indexOf(fmt))}
                                disabled={isBusy}
                                status="info"
                                style={{ marginVertical: 2 }}
                            >
                                {`Import ${fmt.name} (.${fmt.extension})`}
                            </Button>
                        ))}
                    </Layout>
                ) : (
                    <Button
                        appearance="ghost"
                        onPress={() => setVisibleSection("import")}
                        disabled={isBusy}
                        status="primary"
                    >
                        {"Import external vault"}
                    </Button>
                )}
            </View>
            <FilePickerModal
                extension={
                    importFormatIndex !== null ? IMPORT_FORMATS[importFormatIndex].extension : null
                }
                onSelect={handleFilePicked}
                onCancel={closePicker}
                title={
                    importFormatIndex !== null
                        ? `Select ${IMPORT_FORMATS[importFormatIndex].name} file`
                        : "Select a file"
                }
                visible={importFormatIndex !== null}
            />
        </Card>
    );
}

const styles = StyleSheet.create({
    card: {
        marginHorizontal: 10,
        marginTop: 6,
        marginBottom: 6
    },
    headerContainer: {
        padding: 10
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: "600"
    },
    section: {
        paddingHorizontal: 10
    },
    sectionLabel: {
        marginBottom: 4,
        fontWeight: "600"
    }
});
