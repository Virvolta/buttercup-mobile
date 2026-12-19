import { VaultSourceID } from "buttercup";
import { getVaultManager } from "./buttercup";
import { storeAutofillCredentials } from "./intermediateCredentials";
import { notifySuccess } from "../library/notifications";

interface TrashItemData {
    id: string;
    title: string;
    type: "entry" | "group";
    entryType?: number;
    entryProperties?: Record<string, string>;
}

/** Get all items (entries + sub-groups) in the trash group for a source */
export function getTrashItems(sourceID: VaultSourceID): Array<TrashItemData> {
    const source = getVaultManager().getSourceForID(sourceID);
    if (!source || source.status !== "unlocked") return [];
    const trashGroup = source.vault.getTrashGroup();
    if (!trashGroup) return [];

    const entries = trashGroup.getEntries().map((entry: any) => ({
        id: entry.id,
        title: entry.getProperty("title") as string,
        type: "entry" as const,
        entryType: entry.getType(),
        entryProperties: entry.getProperties()
    }));
    const groups = trashGroup.getGroups().map((group: any) => ({
        id: group.id,
        title: group.getTitle(),
        type: "group" as const
    }));
    return [...groups, ...entries];
}

/** Restore an item (entry or group) to vault root (first non-trash group if available) */
export async function restoreTrashItem(sourceID: VaultSourceID, itemID: string): Promise<void> {
    const source = getVaultManager().getSourceForID(sourceID);
    if (!source) throw new Error(`No source found for ID: ${sourceID}`);
    const trashGroup = source.vault.getTrashGroup();
    if (!trashGroup) throw new Error("No trash group available");

    // Find the item — check direct trash entries first, then sub-groups recursively
    let item: any = trashGroup.findEntryByID(itemID);
    if (!item) {
        for (const subGroup of trashGroup.getAllGroups()) {
            item = subGroup.findEntryByID(itemID);
            if (item) break;
        }
    }
    // Check if the item itself is the trash group (cannot restore)
    if (!item && trashGroup.id === itemID) {
        throw new Error("Cannot restore the trash group itself");
    }
    if (!item) throw new Error(`Item not found in trash: ${itemID}`);

    // Buttercup doesn't persist original parent after moving to trash.
    // Restore to first non-trash group, or to vault root.
    const topLevelGroups = source.vault.getGroups().filter((g: any) => g.isTrash() === false);
    const targetGroup = topLevelGroups.length > 0 ? topLevelGroups[0] : null;

    if (targetGroup) {
        item.moveToGroup(targetGroup);
    }

    await source.save();
    await storeAutofillCredentials(sourceID);
    notifySuccess("Restored", "Item was restored from trash");
}

/** Permanently delete an item (entry or group) from trash */
export async function permanentlyDeleteTrashItem(
    sourceID: VaultSourceID,
    itemID: string,
    itemType: "entry" | "group"
): Promise<void> {
    const source = getVaultManager().getSourceForID(sourceID);
    if (!source) throw new Error(`No source found for ID: ${sourceID}`);
    const trashGroup = source.vault.getTrashGroup();
    if (!trashGroup) throw new Error("No trash group available");

    let item: any;
    if (itemType === "entry") {
        item = trashGroup.findEntryByID(itemID);
    } else {
        // Search sub-groups recursively for group items
        const findGroup = (g: any): any => {
            if (g.id === itemID) return g;
            for (const sub of g.getAllGroups()) {
                const found = findGroup(sub);
                if (found) return found;
            }
            return null;
        };
        item = findGroup(trashGroup);
    }
    if (!item) throw new Error(`Item not found in trash: ${itemID}`);

    item.delete(true); // skipTrash = permanent deletion
    await source.save();
    await storeAutofillCredentials(sourceID);
    notifySuccess("Deleted", "Item was permanently deleted");
}

/** Empty entire trash using core API */
export async function emptyTrash(sourceID: VaultSourceID): Promise<void> {
    const source = getVaultManager().getSourceForID(sourceID);
    if (!source) throw new Error(`No source found for ID: ${sourceID}`);
    const trashGroup = source.vault.getTrashGroup();
    if (!trashGroup) return; // Nothing to empty

    source.vault.emptyTrash(); // Core API: removes ALL trash contents permanently
    await source.save();
    await storeAutofillCredentials(sourceID);
    notifySuccess("Trash emptied", "All items were permanently deleted from trash");
}
