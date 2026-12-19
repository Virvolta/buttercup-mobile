import { VaultSourceID, VaultSourceStatus } from "buttercup";
import { exportVaultToCSV } from "@buttercup/exporter";
import { writeFile, DocumentDirectoryPath } from "react-native-fs";
import path from "path-browserify";
import { Share } from "react-native";
import { setBusyState } from "./busyState";
import { notifyError, notifySuccess } from "../library/notifications";
import { getVaultManager as getVMMgr } from "./buttercup";

const UTF8_BOM = "﻿";

/** Convert a filename string to a vault name (strip path separators + .bcup extension). */
function filenameToVaultName(filename: string): string {
    let output = filename;
    if (/\//.test(output)) {
        output = output.split("/").pop();
    }
    return output.replace(/\.bcup$/i, "") || filename;
}

/**
 * Exporte le contenu CSV d'un coffre verrouille.
 * Ecrit le fichier dans le dossier Documents de l'app et retourne le chemin + le contenu CSV.
 */
export async function exportVaultCSVContent(
    sourceID: VaultSourceID
): Promise<{ path: string; csv: string }> {
    const vaultManager = getVMMgr();
    const source = vaultManager.getSourceForID(sourceID);

    if (!source) {
        throw new Error(`No source found for ID: ${sourceID}`);
    }

    if (source.status !== VaultSourceStatus.Unlocked) {
        throw new Error("Cannot export vault: Source is not unlocked");
    }

    const csv = await exportVaultToCSV(source.vault);

    const baseName = filenameToVaultName(source.name || "vault");
    const filename = `${baseName}_export.csv`;
    const filePath = path.join(DocumentDirectoryPath, filename);

    await writeFile(filePath, `${UTF8_BOM}${csv}`, "utf8");

    return { path: filePath, csv };
}

/**
 * Exporte le coffre en CSV, ecrit localement puis tente le partage via l'OS.
 * Sur Android, le partage d'URI fichier peut echouer selon la version RN — fallback notification du chemin.
 */
export async function shareVaultCSV({ sourceID }: { sourceID: VaultSourceID }): Promise<void> {
    setBusyState("Exporting...");
    try {
        const result = await exportVaultCSVContent(sourceID);

        const shareUrl = result.path.startsWith("file://") ? result.path : `file://${result.path}`;

        try {
            await Share.share(
                {
                    message: result.csv,
                    title: "Buttercup Vault Export",
                    url: shareUrl
                },
                {
                    dialogTitle: "Export CSV"
                }
            );
        } catch (_shareError) {
            // Fallback: sur Android (RN 0.72.x), Share.share() avec uri ne fonctionne pas toujours.
            // On notifie simplement l'utilisateur du chemin du fichier.
            notifySuccess("Export saved", `File saved to: ${result.path}`);
        }
    } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        notifyError("Export failed", errMsg);
    } finally {
        setBusyState(null);
    }
}
