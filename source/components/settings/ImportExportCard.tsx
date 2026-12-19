import React, { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Card, Layout, Text } from "@ui-kitten/components";
import { VaultSourceID } from "buttercup";
import { shareVaultCSV } from "../../services/exportVault";
import { IMPORT_FORMATS } from "../../services/importVault";
import { useSingleState } from "react-obstate";
import { VAULT } from "../../state/vault";
import { getBusyState } from "../../services/busyState";

interface ImportExportCardProps {
    sourceID: VaultSourceID;
}

export function ImportExportCard({ sourceID }: ImportExportCardProps) {
    const [visibleSection, setVisibleSection] = useState<"export" | "import" | null>(null);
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

    /**
     * Called when user selects an import format.
     * Fallback actuel : notifie l'integrateur de cable le file picker.
     * L'integrateur doit remplacer ce block par un appel a importVaultFile()
     * apres avoir obtenu le chemin du fichier via le browser mobile existant.
     */
    const handleImportSelect = useCallback(
        async (formatIndex: number) => {
            // TODO — integrateur: câbler la selection de fichier ici.
            // Exemple de signature une fois le chemin resolve :
            //   import { importVaultFile } from "../../services/importVault";
            //   await importVaultFile(sourceID, resolvedFilePath, formatIndex);
            console.log(`Import selected: format index ${formatIndex} for source ${sourceID}`);
        },
        [sourceID]
    );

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
