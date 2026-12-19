import { VaultSourceID } from "buttercup";
import { writeFile, DocumentDirectoryPath } from "react-native-fs";

const BACKUP_PREFIX = "password-change_";

/**
 * Ecrire un backup chiffré du coffre dans le répertoire Documents de l'app.
 * Appelée avant un changement de mot de passe maître.
 * @returns Le chemin absolu du fichier backup créé.
 */
export async function writePasswordChangeBackup(
    _sourceID: VaultSourceID,
    content: string
): Promise<string> {
    const timestamp = Date.now();
    const day = new Date(timestamp);
    const pad = (n: number) => String(n).padStart(2, "0");
    // YYYY-MM-DD_HH-mm-ss (hyphens pour compatibilité Android)
    const dateStr = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}_${pad(day.getHours())}-${pad(day.getMinutes())}-${pad(day.getSeconds())}`;
    const fileName = `${BACKUP_PREFIX}${dateStr}_${timestamp}.bcup`;
    const backupPath = `${DocumentDirectoryPath}/${fileName}`;

    try {
        await writeFile(backupPath, content, "utf8");
        return backupPath;
    } catch (err) {
        console.error("Failed writing password-change backup:", err);
        throw err;
    }
}
