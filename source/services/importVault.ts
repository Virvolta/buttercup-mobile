import { Vault, VaultSourceID, createVaultFacade, consumeVaultFacade } from "buttercup";
import { getVaultManager as getVMMgr } from "./buttercup";
import {
    BitwardenImporter,
    ButtercupCSVImporter,
    CSVImporter,
    KeePass2XMLImporter,
    KeePassXCCSVImporter,
    LastPassImporter,
    OnePasswordImporter,
    OnePassword1PUXImporter
} from "@buttercup/importer";
import { readFile, DocumentDirectoryPath } from "react-native-fs";
import path from "path-browserify";
import { notifyError, notifySuccess } from "../library/notifications";
import { setBusyState } from "./busyState";

/**
 * Types des formats d'import supportes.
 * Chaque importer accepte le contenu brut en constructeur puis exporte un Vault via .export().
 */
export const IMPORT_FORMATS = [
    { name: "Bitwarden", extension: "json", Importer: BitwardenImporter },
    { name: "Buttercup CSV", extension: "csv", Importer: ButtercupCSVImporter },
    { name: "CSV (generic)", extension: "csv", Importer: CSVImporter },
    { name: "KeePass 2.x", extension: "xml", Importer: KeePass2XMLImporter },
    { name: "KeePassXC", extension: "csv", Importer: KeePassXCCSVImporter },
    { name: "LastPass", extension: "csv", Importer: LastPassImporter },
    { name: "1Password", extension: "1pif", Importer: OnePasswordImporter },
    { name: "1Password 1PUX", extension: "1pux", Importer: OnePassword1PUXImporter }
] as const;

/**
 * Instancie un importer depuis du contenu texte brut et retourne le Vault resultante.
 * Contournement de loadFromFile (qui utilise fs.node) — les constructeurs acceptent directement une string.
 */
export async function importFromRawData(
    Importer:
        | typeof BitwardenImporter
        | typeof ButtercupCSVImporter
        | typeof CSVImporter
        | typeof KeePass2XMLImporter
        | typeof KeePassXCCSVImporter
        | typeof LastPassImporter
        | typeof OnePasswordImporter
        | typeof OnePassword1PUXImporter,
    rawData: string,
    name?: string
): Promise<Vault> {
    switch (Importer.name) {
        case "BitwardenImporter":
            return new (Importer as typeof BitwardenImporter)(rawData).export();
        case "ButtercupCSVImporter":
            return new (Importer as typeof ButtercupCSVImporter)(rawData).export();
        case "CSVImporter":
            return new (Importer as typeof CSVImporter)(rawData, name).export();
        case "KeePass2XMLImporter":
            return new (Importer as typeof KeePass2XMLImporter)(rawData).export();
        case "KeePassXCCSVImporter":
            return new (Importer as typeof KeePassXCCSVImporter)(rawData).export();
        case "LastPassImporter":
            return new (Importer as typeof LastPassImporter)(rawData).export();
        case "OnePasswordImporter":
            return new (Importer as typeof OnePasswordImporter)(rawData).export();
        case "OnePassword1PUXImporter":
            return new (Importer as typeof OnePassword1PUXImporter)(rawData).export();
        default:
            throw new Error(`Unknown importer: ${Importer.name}`);
    }
}

/**
 * Fusionne un coffre importe dans le coffre courant.
 * Pattern identique a mergeVaults du desktop (source/main/services/buttercup.ts:394).
 */
export async function mergeVaults(
    targetSourceID: VaultSourceID,
    incomingVault: Vault
): Promise<void> {
    const vaultManager = getVMMgr();
    const source = vaultManager.getSourceForID(targetSourceID);

    if (!source) {
        throw new Error(`No source found for ID: ${targetSourceID}`);
    }

    const incomingFacade = createVaultFacade(incomingVault);
    consumeVaultFacade(source.vault, incomingFacade, { mergeMode: true });
    await source.save();
}

/**
 * Lit un fichier de vault externe et l'importe dans le coffre courant.
 * @param sourceID     ID de la source cible (coffre ouvert)
 * @param fileURI      URI ou chemin absolu du fichier a importer
 * @param formatIndex  Index dans IMPORT_FORMATS pour identifier l'importer
 */
export async function importVaultFile(
    sourceID: VaultSourceID,
    fileURI: string,
    formatIndex: number
): Promise<void> {
    setBusyState("Importing vault...");
    try {
        // Determiner le chemin absolu du fichier
        let resolvedPath: string;
        if (fileURI.startsWith("file://")) {
            resolvedPath = fileURI.slice(7);
        } else if (fileURI.startsWith(DocumentDirectoryPath)) {
            resolvedPath = fileURI;
        } else {
            // Nom relatif stocke dans le dossier Documents
            resolvedPath = path.join(DocumentDirectoryPath, fileURI);
        }

        const rawData = await readFile(resolvedPath);
        const format = IMPORT_FORMATS[formatIndex];
        const importedVault = await importFromRawData(format.Importer, rawData, format.name);
        await mergeVaults(sourceID, importedVault);
        notifySuccess("Import successful", `Imported from ${format.name} (.${format.extension})`);
    } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        notifyError("Import failed", `Error: ${errMsg}`);
    } finally {
        setBusyState(null);
    }
}
